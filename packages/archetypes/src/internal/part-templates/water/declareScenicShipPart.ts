import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeScenicShip as ScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { builtCount } from "../../authored-measures/builtCount";
import { quantity } from "../../authored-measures/quantity";
import { sum } from "../../authored-measures/sum";
import { SCENIC_SHIP_FORMS } from "../../watercraft-geometry/SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_UNITS } from "../../watercraft-geometry/SCENIC_SHIP_UNITS";
import { listShipConstraints } from "../../watercraft-geometry/listShipConstraints";
import { listShipLaws } from "../../watercraft-geometry/listShipLaws";
import { referShip } from "../../watercraft-geometry/referShip";
import type { IStatedCount } from "../IStatedCount";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { spokeCount } from "../mechanism/spokeCount";
import { stroking } from "../mechanism/stroking";
import { times } from "../mechanism/times";
import { statedCounts } from "../statedCounts";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";
import { oarHang } from "./oarHang";
import { shipHelm } from "./shipHelm";
import { shipHouse } from "./shipHouse";
import { shipHull } from "./shipHull";
import { shipOars } from "./shipOars";
import { shipSails } from "./shipSails";

const NAMES = Object.keys(SCENIC_SHIP_UNITS) as ScenicShip.Dimension[];

/** The fewest benches along a side of a rowed ship. */
const BENCHES: number = 1;

/** How each oar hangs in its lock over the deck. */
const HANG = oarHang<keyof ShipSize>(
  "oarRest",
  sum<keyof ShipSize>(quantity("freeboard"), quantity("lock")),
);

/** Declare a fictional ship on its waterline with its bow toward `+Z`, rowed, sailed or powered. */
export function declareScenicShipPart(params: ScenicShip.IPartParams): IAutoMoviePartAssembly {
  const { build: made, benches: stated = 4, masts, drawings } = params;
  const benches: number = builtCount(stated, BENCHES);
  const form: ScenicShip.IForm =
    params.kind === "own" ? params.form : SCENIC_SHIP_FORMS[params.kind].form;
  const build: ScenicShip.IBuild = { ...ScenicShip.BUILD, ...made };
  const reference: Readonly<Partial<Record<ScenicShip.Dimension, number>>> =
    params.kind === "own" ? referShip(form) : ScenicShip.REFERENCE[params.kind];
  const sizes: Readonly<Partial<Record<ScenicShip.Dimension, PartMeasure>>> = params;
  const own: Readonly<Partial<Record<ScenicShip.Dimension, PartMeasure>>> = Object.fromEntries(
    NAMES.map((name) => [name, sizes[name] ?? reference[name]]),
  );
  const read = (name: ScenicShip.PlainDimension): number | undefined =>
    params[name] ?? reference[name];

  // The posts of the rail are counted, and the two turns stand in a table.
  const counted = {
    straight: read("straight") ?? (2 / 3) * (read("length") ?? 0),
    gate: read("gate") ?? 0,
    postSpacing: read("postSpacing") ?? 0,
  };
  const turns = { wheelTurn: read("wheelTurn") ?? 0, rudderTurn: read("rudderTurn") ?? 0 };
  return declareDrawnPart<keyof ShipSize>(
    {
      family: "scenic ship",
      units: { ...SCENIC_SHIP_UNITS, oarRest: "degrees", oarLift: "degrees" },
      laws: {
        ...listShipLaws(form, sizes.mass !== undefined),
        ...(form.oars ? { oarRest: HANG.rest, oarLift: HANG.lift } : {}),
      },
      constraints: listShipConstraints(form, benches, build),
    },
    own,
    (named) =>
      statedCounts(
        shipOf({ ...named, ...turns }, turns, counted, form, build, benches, masts, drawings),
        "scenic ship",
        {
          ...(form.oars
            ? { benches: { count: stated, least: BENCHES, reason: "Rowers sit on a bench." } }
            : {}),
          ...(form.helm === "oar" ? {} : { spokes: spokeCount(build.helm.spokes) }),
          ...(form.sails
            ? Object.fromEntries(
                (masts ?? build.masts).map(({ yards }, mast): [string, IStatedCount] => [
                  `yards${mast}`,
                  { count: yards, least: 0, reason: "A mast can stand bare." },
                ]),
              )
            : {}),
        },
      ),
  );
}

function shipOf(
  size: ShipSize,
  turns: Readonly<Record<"wheelTurn" | "rudderTurn", number>>,
  counted: Readonly<Record<"straight" | "gate" | "postSpacing", number>>,
  form: ScenicShip.IForm,
  build: ScenicShip.IBuild,
  benches: number,
  masts: ScenicShip.IPartParams["masts"],
  drawings: ScenicShip.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const oars = form.oars && benches > 0 ? shipOars(benches, size, build) : undefined;
  const outfits: readonly IShipOutfit[] = [
    ...(oars === undefined ? [] : [oars]),
    ...(form.sails ? [shipSails(masts, size, build)] : []),
    shipHelm(form.helm, size, build),
  ];
  const solids: Record<string, IPartSolid> = {
    ...shipHull(form.built, size, counted, oars?.stands),
    ...(form.helm === "house" ? shipHouse(form.built, size) : {}),
  };
  const sites: Record<string, IPartContact> = { ...decks(form.oars, size, build) };
  const members: Record<string, IPartMember> = {};
  for (const outfit of outfits) {
    Object.assign(solids, outfit.solids);
    Object.assign(sites, outfit.sites);
    Object.assign(members, outfit.members);
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    couplings:
      form.helm === "oar"
        ? []
        : [
            stroking("rudder", "helmWheel", [
              [-turns.wheelTurn, -turns.rudderTurn],
              [turns.wheelTurn, turns.rudderTurn],
            ]),
          ],
    opposed: form.helm === "oar" ? ["rudder"] : ["helmWheel", "rudder"],
    pairs: outfits.flatMap(({ pairs }) => pairs),
    // Of the whole ship, which displaces its mass at its draft.
    totalKg: size.mass,
    drawings,
  });
}

/** The parts of the deck where people walk, board and work. */
function decks(
  rowed: boolean,
  size: ShipSize,
  { aftDeck }: ScenicShip.IBuild,
): Readonly<Record<string, IPartContact>> {
  const { freeboard, beam, walkway, railRadius } = size;
  // Inboard of the port rail; the passage of a rowed ship runs down its middle.
  const beside: PartMeasure = minus(times(0.5, minus(beam, walkway)), times(2, railRadius));
  const upward = facing("+y");
  return {
    top: padContact([walkway, size.straight], [rowed ? 0 : beside, freeboard, 0], upward),
    boarding: padContact(
      [minus(size.gate, times(2, railRadius)), walkway],
      [beside, freeboard, 0],
      facing("+y", "+z"),
    ),
    aftTop: padContact(
      [times(aftDeck.width, beam), times(aftDeck.depth, size.length)],
      [0, freeboard, times(-aftDeck.behind, size.length)],
      upward,
    ),
  };
}
