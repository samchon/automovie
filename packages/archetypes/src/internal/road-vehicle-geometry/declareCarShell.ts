import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { outlineCarArch } from "./outlineCarArch";
import { declareCarDeck } from "./declareCarDeck";
import { declareCarPanel } from "./declareCarPanel";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The bonnet lid's thickness, metres. */
const LID = 0.03;

/** The floor's thickness, metres. */
const FLOOR = 0.12;

/** The windscreen pillars' lean: the roof's front edge stands this far back. */
const SCREEN = 0.35;

/**
 * The floor, open at each wheel, the bumper with the panel over it, the front
 * wings, the bonnet with its lid, and the roof on its pillars.
 */
export function declareCarShell(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at, z, arch } = l;
  const body = CAR_LOOKS.body;
  const { bumperTop } = l.d;
  // The bonnet rises from its leading edge to the belt at the windscreen's foot.
  const lead = difference(belt, l.d.bonnetDrop);
  const roofHeight = difference(difference(top, CAR_SHEETS.roof), floor);
  const nose = (y: Bind<number>, back: Bind<number> = 0): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y, z: difference(z.front, back) },
  });
  const cowl = shiftCarAnchor(at.firewall, { y: difference(belt, floor) });
  // Where the bonnet's line passes over the bumper's rear face.
  const shoulder: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: nose(lead),
      toward: { to: cowl },
      stop: { plane: { ...nose(0, CAR_SHEETS.bumper), turn: { x: 90 } } },
    },
  };
  const deck = declareCarDeck({
    id: "floor",
    top: floor,
    bottom: difference(floor, FLOOR),
    edge: [
      [z.rear, half],
      ...(["rear", "front"] as const).flatMap((end) => {
        const aft = difference(arch[end], arch.radius);
        const fore = sum(arch[end], arch.radius);
        return [
          [aft, half],
          [aft, arch.inside[end]],
          [fore, arch.inside[end]],
          [fore, half],
        ] as const;
      }),
      [z.front, half],
    ],
    ...body,
  });
  const wings = (
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).map(([side, sign]) =>
    declareCarPanel({
      id: `wing-front-${side}`,
      sign,
      inside: difference(half, CAR_SHEETS.skin),
      thickness: CAR_SHEETS.skin,
      outer: [
        { x: z.hinge, y: floor },
        ...outlineCarArch(l, "front"),
        { x: difference(z.front, CAR_SHEETS.bumper), y: floor },
        shoulder,
        cowl,
        { x: z.hinge, y: belt },
      ],
      ...body,
    }),
  );
  const { parts, connections } = declareBoxes<CarDimension>([
    {
      id: "bumper",
      size: [l.d.width, difference(bumperTop, floor), CAR_SHEETS.bumper],
      on: nose(floor),
      by: { y: "min", z: "max" },
      ...body,
    },
    {
      // Shuts the cabin off from the wings above the wheelhouses.
      id: "cowl",
      size: [
        difference(l.d.width, 2 * CAR_SHEETS.skin),
        difference(belt, arch.crown),
        CAR_SHEETS.liner,
      ],
      on: cowl,
      by: { y: "max", z: "min" },
      ...CAR_LOOKS.dark,
    },
  ]);
  const roofLine = (anchor: Bind<IAutoMovieModelAnchor>, back: Bind<number>) =>
    shiftCarAnchor(anchor, { y: roofHeight, z: back });
  return {
    parts: [
      deck.part,
      ...wings.map(({ part }) => part),
      ...parts,
      {
        // From the rear of the cabin to the windscreen's head.
        id: "roof",
        shape: {
          type: "plate",
          width: l.d.width,
          thickness: CAR_SHEETS.roof,
          from: roofLine(at.back, 0),
          to: roofLine(at.firewall, -SCREEN),
          lies: "above",
        },
        ...body,
      },
      {
        id: "front-panel",
        shape: {
          type: "convex",
          points: across(half, [
            nose(bumperTop),
            nose(lead),
            nose(bumperTop, CAR_SHEETS.bumper),
            shoulder,
          ]),
        },
        ...body,
      },
      {
        // What fills the bonnet between the front wheelhouses.
        id: "bonnet",
        shape: {
          type: "convex",
          points: across(arch.inside.front, [
            nose(floor, CAR_SHEETS.bumper),
            shoulder,
            at.firewall,
            cowl,
          ]),
        },
        ...body,
      },
      {
        id: "bonnet-lid",
        shape: {
          type: "convex",
          points: across(difference(half, 0.02), [
            nose(lead),
            nose(sum(lead, LID)),
            cowl,
            shiftCarAnchor(cowl, { y: LID }),
          ]),
        },
        ...body,
      },
      ...declareBars<CarDimension>(pillars(l)),
    ],
    connections: [
      deck.connection,
      ...wings.map(({ connection }) => connection),
      ...connections,
    ],
    joints: [
      {
        id: "bonnet",
        kind: "hinge",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["bonnet-lid"],
        rides: null,
        travel: l.d.bonnetSwing,
      },
    ],
    sites: [
      {
        // A sitter perches on the lid's leading edge, facing ahead.
        id: "perchEdge",
        kind: "seat",
        at: nose(sum(lead, LID)),
        rides: "bonnet",
        width: difference(l.d.width, 0.04),
        depth: 0.25,
      },
      {
        // The opener stands ahead of the car and hooks the lid's leading edge.
        id: "bonnetGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "min", z: "max" },
          offset: { y: scaled(0.5, LID) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        grip: "hook",
        aperture: LID,
        length: CAR_RECIPE_HANDLE.length,
      },
    ],
  };
}

/** A side profile of corners on the centre line, carried across the car. */
function across(
  half: Bind<number>,
  profile: readonly Bind<IAutoMovieModelAnchor>[],
): Bind<IAutoMovieModelPoint>[] {
  return profile.flatMap((corner) => [
    shiftCarAnchor(corner, { x: scaled(-1, half) }),
    shiftCarAnchor(corner, { x: half }),
  ]);
}

/**
 * The windscreen's pillars, and the rear pair of a sedan and a hatchback. A
 * van's walls and a pickup's cab partition carry the roof behind.
 */
function pillars(l: ICarLayout): Bind<IBarRow>[] {
  const ends = [
    ["front", l.at.firewall, -SCREEN],
    ["rear", l.at.back, 0],
  ] as const;
  const inside = difference(l.half, 0.03);
  const foot = difference(l.belt, l.floor);
  const head = difference(difference(l.top, CAR_SHEETS.roof), l.floor);
  return ends
    .slice(0, l.kind === "van" || l.kind === "pickup" ? 1 : 2)
    .flatMap(([end, base, lean]) =>
      (
        [
          ["left", 1],
          ["right", -1],
        ] as const
      ).map(([side, sign]) => ({
        id: `pillar-${end}-${side}`,
        radius: 0.03,
        from: shiftCarAnchor(base, { x: scaled(sign, inside), y: foot }),
        to: shiftCarAnchor(base, { x: scaled(sign, inside), y: head, z: lean }),
        ...CAR_LOOKS.body,
      })),
    );
}
