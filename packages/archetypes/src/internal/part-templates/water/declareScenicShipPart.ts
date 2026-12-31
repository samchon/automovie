import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeScenicShip } from "../../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { quantity } from "../../authored-measures/quantity";
import { sum } from "../../authored-measures/sum";
import { SCENIC_SHIP_FORMS } from "../../watercraft-geometry/SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_UNITS } from "../../watercraft-geometry/SCENIC_SHIP_UNITS";
import { listShipConstraints } from "../../watercraft-geometry/listShipConstraints";
import { listShipLaws } from "../../watercraft-geometry/listShipLaws";
import { referShip } from "../../watercraft-geometry/referShip";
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
import { times } from "../mechanism/times";
import { statedCounts } from "../statedCounts";
import type { IShipOutfit } from "./IShipOutfit";
import type { ShipSize } from "./ShipSize";
import { oarHang } from "./oarHang";
import { shipHelm } from "./shipHelm";
import { shipHouse } from "./shipHouse";
import { shipHull } from "./shipHull";
import { vehicleCopies } from "../vehicleCopies";
import { shipOars } from "./shipOars";
import { shipSails } from "./shipSails";

const NAMES = Object.keys(SCENIC_SHIP_UNITS) as AutoMovieArchetypeScenicShip.Dimension[];


/** How each oar hangs in its lock over the deck. */
const HANG = oarHang<keyof ShipSize>(
  "oarRest",
  sum<keyof ShipSize>(quantity("freeboard"), quantity("lock")),
);

/** Declare a fictional ship on its waterline with its bow toward `+Z`, rowed, sailed or powered. */
export function declareScenicShipPart(params: AutoMovieArchetypeScenicShip.IPartParams): IAutoMoviePartAssembly {
  const { build: made, benches = 4, masts, drawings } = params;
  const form: AutoMovieArchetypeScenicShip.IForm =
    params.kind === "own" ? params.form : SCENIC_SHIP_FORMS[params.kind].form;
  const build: AutoMovieArchetypeScenicShip.IBuild = { ...AutoMovieArchetypeScenicShip.BUILD, ...made };
  const reference: Readonly<Partial<Record<AutoMovieArchetypeScenicShip.Dimension, number>>> =
    params.kind === "own" ? referShip(form) : AutoMovieArchetypeScenicShip.REFERENCE[params.kind];
  const sizes: Readonly<Partial<Record<AutoMovieArchetypeScenicShip.Dimension, PartMeasure>>> = params;
  const own: Readonly<Partial<Record<AutoMovieArchetypeScenicShip.Dimension, PartMeasure>>> = Object.fromEntries(
    NAMES.map((name) => [name, sizes[name] ?? reference[name]]),
  );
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
        shipOf(named, form, build, benches, masts, drawings),
        "scenic ship",
        form.helm === "oar" ? {} : { spokes: spokeCount(build.helm.spokes) },
      ),
  );
}

function shipOf(
  size: ShipSize,
  form: AutoMovieArchetypeScenicShip.IForm,
  build: AutoMovieArchetypeScenicShip.IBuild,
  benches: number,
  masts: AutoMovieArchetypeScenicShip.IPartParams["masts"],
  drawings: AutoMovieArchetypeScenicShip.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const oars = form.oars ? shipOars(benches, size, build) : undefined;
  const outfits: readonly IShipOutfit[] = [
    ...(oars === undefined ? [] : [oars]),
    ...(form.sails ? [shipSails(masts, size, build)] : []),
    shipHelm(form.helm, size, build),
  ];
  const solids: Record<string, IPartSolid> = {
    ...shipHull(form.built, size, oars?.stands, drawings),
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
    groups: [
      ...outfits.flatMap(({ groups }) => groups ?? []),
      ...(oars === undefined ? [] : ([-1, 1] as const).map((sign) => ({
        index: "gate",
        first: sign === -1 ? 2 : 3,
        count: { name: "benches", value: benches, least: 1, reason: "Rowers sit on a bench." },
        atLast: vehicleCopies("{gate.next}", {
          portPost: [minus(times(0.5, size.beam), size.railRadius), size.freeboard, times(sign, times(0.5, size.gate))],
        }),
      }))),
    ],
    couplings:
      form.helm === "oar"
        ? []
        : [
            {
              type: "table",
              id: "rudderStroke",
              leader: { of: "helmWheel" },
              follower: { of: "rudder" },
              rows: [
                { leader: times(-1, size.wheelTurn), follower: times(-1, size.rudderTurn) },
                { leader: size.wheelTurn, follower: size.rudderTurn },
              ],
            },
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
  { aftDeck }: AutoMovieArchetypeScenicShip.IBuild,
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
      [0, freeboard, times(-1, times(aftDeck.behind, size.length))],
      upward,
    ),
  };
}
