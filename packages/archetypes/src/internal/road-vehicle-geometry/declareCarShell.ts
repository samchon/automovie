import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarDeck } from "./declareCarDeck";
import { declareCarPanel } from "./declareCarPanel";
import { outlineCarArch } from "./outlineCarArch";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * The floor, open at each wheel, the bumper with the panel over it, the front
 * wings, the room under the bonnet's lid with its firewall and, where the car
 * has one, its engine, the windscreen, and the roof on its pillars.
 */
export function declareCarShell(
  l: ICarLayout,
  engine: boolean,
  detail?: AutoMovieArchetypeDetail.TMode,
): ICarGroup & Pick<AutoMovieArchetypeDetail.ISelection<CarDimension>, "drawings"> {
  const { half, floor, belt, top, at, z, arch } = l;
  const { sheet, bonnet, pillar } = l.build;
  const body = l.looks.body;
  const { bumperTop } = l.d;
  // The bonnet rises from its leading edge to the belt at the windscreen's foot.
  const lead = difference(belt, l.d.bonnetDrop);
  const roofHeight = difference(difference(top, sheet.roof), floor);
  const nose = (
    y: Bind<number>,
    back: Bind<number> = 0,
  ): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y, z: difference(z.front, back) },
  });
  // The panel over the bumper, on which the lenses lie, and the bonnet's edge above it.
  const face = (y: Bind<number>): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y, z: z.nose },
  });
  const cowl = shiftCarAnchor(at.firewall, { y: difference(belt, floor) });
  // Where the bonnet's line passes over the bumper's rear face.
  const shoulder: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: face(lead),
      toward: { to: cowl },
      stop: { plane: { ...nose(0, sheet.bumper), turn: { x: 90 } } },
    },
  };
  const deck = declareCarDeck({
    id: "floor",
    top: floor,
    bottom: difference(floor, sheet.floor),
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
      inside: difference(half, sheet.skin),
      thickness: sheet.skin,
      outer: [
        { x: z.hinge, y: floor },
        ...outlineCarArch(l, "front"),
        { x: difference(z.front, sheet.bumper), y: floor },
        shoulder,
        cowl,
        { x: z.hinge, y: belt },
      ],
      ...body,
    }),
  );
  const bumperHeight = difference(bumperTop, floor);
  const { parts, connections } = declareBoxes<CarDimension>([
    {
      id: "bumper",
      size: [l.d.width, bumperHeight, sheet.bumper],
      on: nose(floor),
      by: { y: "min", z: "max" },
      ...body,
    },
    {
      // Shuts the cabin off from the wings above the wheelhouses.
      id: "cowl",
      size: [
        difference(l.d.width, scaled<never>(2, sheet.skin)),
        difference(belt, arch.crown),
        sheet.liner,
      ],
      on: cowl,
      by: { y: "max", z: "min" },
      ...l.looks.dark,
    },
    {
      // Shuts the cabin off from the room under the bonnet.
      id: "firewall",
      size: [
        scaled(2, arch.inside.front),
        difference(arch.crown, floor),
        sheet.liner,
      ],
      on: at.firewall,
      by: { y: "min", z: "min" },
      ...l.looks.dark,
    },
  ]);
  const motor = l.build.engine;
  const free = sum<never>(sheet.bumper, motor.gap);
  const rise = scaled(motor.height, difference(lead, floor));
  const roofLine = (anchor: Bind<IAutoMovieModelAnchor>, back: Bind<number>) =>
    shiftCarAnchor(anchor, { y: roofHeight, z: back });
  return {
    drawings: detail === "high" ? [{
      part: "bumper",
      form: bumper(half, bumperHeight, sheet.bumper),
    }] : [],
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
          thickness: sheet.roof,
          from: roofLine(at.back, 0),
          to: roofLine(at.firewall, scaled<never>(-1, pillar.lean)),
          lies: "above",
        },
        ...body,
      },
      {
        id: "front-panel",
        shape: {
          type: "convex",
          points: across(half, [
            face(bumperTop),
            face(lead),
            nose(bumperTop, sheet.bumper),
            shoulder,
          ]),
        },
        ...body,
      },
      ...(engine
        ? [
            {
              // On the floor between the front wheelhouses.
              id: "engine",
              shape: {
                type: "convex" as const,
                points: across(scaled(motor.width, arch.inside.front), [
                  nose(floor, free),
                  nose(sum(floor, rise), free),
                  shiftCarAnchor(at.firewall, { z: sum<never>(sheet.liner, motor.gap) }),
                  shiftCarAnchor(at.firewall, { y: rise, z: sum<never>(sheet.liner, motor.gap) }),
                ]),
              },
              ...l.looks.engine,
            },
          ]
        : []),
      {
        id: "bonnet-lid",
        shape: {
          type: "convex",
          points: across(difference(half, bonnet.inset), [
            face(lead),
            face(sum(lead, bonnet.lid)),
            cowl,
            shiftCarAnchor(cowl, { y: bonnet.lid }),
          ]),
        },
        ...body,
      },
      {
        // Between the pillars, from behind the lid's hinge to the roof's edge.
        id: "windscreen",
        shape: {
          type: "convex",
          points: across(difference(half, sum<never>(pillar.inset, pillar.radius)), [
            cowl,
            shiftCarAnchor(cowl, { z: scaled<never>(-1, sheet.pane) }),
            roofLine(at.firewall, scaled<never>(-1, pillar.lean)),
            roofLine(at.firewall, difference<never>(scaled<never>(-1, pillar.lean), sheet.pane)),
          ]),
        },
        ...l.looks.glass,
      },
      ...declareBars<CarDimension>(pillars(l)),
    ],
    fits: (["left", "right"] as const).map((side) => ({
      parts: [`pillar-front-${side}`, "roof", "cowl", `wing-front-${side}`],
      depth: pillar.radius,
    })),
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
      sitting({
        // The lid's leading edge, open ahead.
        id: "perchEdge",
        at: face(sum(lead, bonnet.lid)),
        rides: "bonnet",
        width: difference(l.d.width, scaled<never>(2, bonnet.inset)),
        depth: bonnet.perch,
      }),
      {
        // The same edge from below, where the lid is lifted.
        id: "bonnetGrip",
        symmetry: "none",
        at: {
          part: "bonnet-lid",
          align: { x: "center", y: "min", z: "max" },
          offset: { y: scaled(0.5, bonnet.lid) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        aperture: bonnet.lid,
        length: l.build.handle.length,
      },
    ],
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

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
 * The windscreen's pillars and the cabin's rear pair, in whose place a partition carries
 * the roof.
 */
function pillars(l: ICarLayout): Bind<IBarRow>[] {
  const { pillar, sheet } = l.build;
  const ends = [
    ["front", l.at.firewall, scaled<never>(-1, pillar.lean)],
    ["rear", l.at.back, 0],
  ] as const;
  const inside = difference(l.half, pillar.inset);
  const foot = difference(l.belt, l.floor);
  const head = difference(difference(l.top, sheet.roof), l.floor);
  return ends
    .slice(0, l.body.parted ? 1 : 2)
    .flatMap(([end, base, lean]) =>
      (
        [
          ["left", 1],
          ["right", -1],
        ] as const
      ).map(([side, sign]) => ({
        id: `pillar-${end}-${side}`,
        radius: pillar.radius,
        from: shiftCarAnchor(base, { x: scaled(sign, inside), y: foot }),
        to: shiftCarAnchor(base, { x: scaled(sign, inside), y: head, z: lean }),
        ...l.looks.body,
      })),
    );
}

/** Wrap the nose into the wings while keeping the rear face against the shell. */
function bumper(half: Bind<number>, height: Bind<number>, depth: number) {
  const section = (level: number, reach: number) => {
    const front = scaled<never>(depth, reach);
    const rear = scaled<never>(0.5, scaled<never>(-1, depth));
    return AutoMovieArchetypeSketch.section<CarDimension>(scaled(level, height), [
      { point: [scaled(-1, half), rear], corner: true },
      { point: [half, rear], corner: true },
      { point: [half, 0], corner: true },
      { point: [scaled(0.9, half), scaled<never>(0.66, front)] },
      { point: [scaled(0.72, half), front], corner: true },
      { point: [scaled(-0.72, half), front], corner: true },
      { point: [scaled(-0.9, half), scaled<never>(0.66, front)] },
      { point: [scaled(-1, half), 0], corner: true },
    ]);
  };
  return AutoMovieArchetypeSketch.loft([
    section(-0.5, 0.24),
    section(0, 0.42),
    section(0.5, 0.5),
  ]);
}
