import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ILeggedContact } from "../entity-rigs/ILeggedContact";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { BIRD_BUILD } from "./BIRD_BUILD";
import { BIRD_COLORS } from "./BIRD_COLORS";

/**
 * A standing pigeon with its wings spread level on four hinges. Each leg has
 * three ball joints and a sole under the base of its toes. The body hides the
 * femur, so the joint at the body stands for hip and knee together.
 */
export function declareBird(
  draw: IAutoMovieModelDraw<Dim>,
  params: AutoMovieArchetypeBird.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBird.Affordance, Dim> {
  const length = { dimension: "length" } as const;
  const span = { dimension: "span" } as const;
  const mass = { dimension: "mass" } as const;
  const build: AutoMovieArchetypeBird.IBuild = {
    ...BIRD_BUILD,
    ...params.build,
  };
  const colors = { ...BIRD_COLORS, ...params.colors };
  const times = scaled<never>;
  const plus = sum<never>;
  const less = difference<never>;
  const lengthOf = (factor: Ratio): Bind<number> => ({
    operator: "*",
    left: factor,
    right: length,
  });
  const spanOf = (factor: Ratio): Bind<number> => ({
    operator: "*",
    left: factor,
    right: span,
  });

  // A longer bird keeps the shares its bones have of the measured one: an estimate.
  const bone: Ratio = { operator: "/", left: 1, right: build.boneLength };
  const armShare = times(plus(build.humerus, build.ulna), bone);
  const arm: Bind<number> = lengthOf(armShare);

  const radius: Bind<number> = lengthOf(build.trunkRadius);
  const head: Bind<number> = lengthOf(build.headRadius);
  const ahead = plus(plus(build.neckReach, build.bill), build.headRadius);

  const chord: Ratio = { operator: "/", left: 1, right: build.aspectRatio };
  const armChord: Bind<number> = spanOf(times(build.armChord, chord));
  const leadShare = times(build.leadShare, times(build.armChord, chord));
  const lead: Bind<number> = spanOf(leadShare);
  const thickness: Bind<number> = lengthOf(build.wingThickness);
  // At full tuck the trailing edge points back along the arm. Reserve the
  // distance from the shoulder to the belly, even with the arm pointing down.
  // The secondaries keep the full arm chord. The primaries fan from the
  // portion of it that can fold, with their stated tip chord at full span.
  // This is a conservative projection, not a collision test. If it
  // leaves no space, keep the spread shape at its stated chord.
  const clearance = less(armShare, times(plus(1, build.shoulderRise), build.trunkRadius));
  const folds: Ratio = { operator: ">", left: clearance, right: 0 };
  const reach: Bind<number> = sum<Dim>(
    scaled(folds, lengthOf(clearance)),
    scaled(less(1, folds), armChord),
  );
  const aft: Bind<number> = {
    operator: "min",
    left: difference(armChord, lead),
    right: reach,
  };
  const tipChord: Bind<number> = spanOf(times(build.tipChord, chord));
  const tipLead: Bind<number> = {
    operator: "max",
    left: 0,
    right: difference(tipChord, reach),
  };
  const hand = (x: number): Bind<number> => ({
    operator: "+",
    left: spanOf(times(0.5, x)),
    right: lengthOf(times(-x, plus(times(build.shoulderInset, build.trunkRadius), armShare))),
  });
  const leg: Bind<number> = lengthOf(build.legRadius);

  const parts: Bind<IAutoMovieModelElement>[] = [
    {
      id: "trunk",
      color: colors.plumage,
      shape: {
        type: "cylinder",
        radius,
        height: lengthOf(times(2, build.trunkReach)),
      },
    },
    { id: "breast", color: colors.plumage, shape: { type: "sphere", radius } },
    { id: "rump", color: colors.plumage, shape: { type: "sphere", radius } },
    {
      id: "neck",
      color: colors.hood,
      shape: {
        type: "strut",
        radius: lengthOf(build.neckRadius),
        from: {
          part: "breast",
          axes: "model",
          offset: { y: lengthOf(times(build.neckRoot, build.trunkRadius)) },
        },
        to: { part: "head" },
      },
    },
    { id: "head", color: colors.hood, shape: { type: "sphere", radius: head } },
    {
      id: "bill",
      color: colors.bill,
      shape: {
        type: "strut",
        radius: lengthOf(build.billRadius),
        from: {
          part: "head",
          axes: "model",
          offset: { z: lengthOf(times(build.billRoot, build.headRadius)) },
        },
        to: {
          part: "head",
          align: { z: "max" },
          axes: "model",
          offset: { z: lengthOf(build.bill) },
        },
      },
    },
    {
      id: "tail",
      color: colors.plumage,
      shape: {
        type: "box",
        width: lengthOf(build.tailWidth),
        height: thickness,
        // The tail ends where the bill's tip lies one length ahead.
        depth: lengthOf(less(less(less(1, ahead), times(2, build.trunkReach)), times(build.tailRoot, build.trunkRadius))),
      },
    },
  ];
  // The trunk's cylinder lies along Z, and each of its parts that must not lie
  // with it turns back to the model's axes.
  const breast: IAutoMovieModelAnchor = { part: "trunk", align: { y: "max" } };
  const rump: IAutoMovieModelAnchor = { part: "trunk", align: { y: "min" } };
  const connections: Bind<IAutoMovieModelConnection>[] = [
    { parent: { part: null, turn: { x: 90 } }, child: { part: "trunk" } },
    { parent: breast, child: { part: "breast" } },
    { parent: rump, child: { part: "rump" } },
    {
      parent: {
        ...breast,
        axes: "model",
        offset: {
          y: lengthOf(plus(build.trunkRadius, build.neckRise)),
          z: lengthOf(build.neckReach),
        },
        turn: {},
      },
      child: { part: "head" },
    },
    {
      parent: {
        ...rump,
        axes: "model",
        offset: { z: lengthOf(times(-1, times(build.tailRoot, build.trunkRadius))) },
        turn: {},
      },
      child: { part: "tail", align: { z: "max" } },
    },
  ];
  const joints: Bind<IAutoMovieModelJoint<AutoMovieArchetypeBird.Affordance>>[] = [];
  const contacts: ILeggedContact<Dim>[] = [];

  for (const [side, x, inner, outer] of SIDES) {
    const tibia: string = `${side}-tibiotarsus`;
    const shank: string = `${side}-tarsometatarsus`;
    const toes: string = `${side}-toes`;
    const belly: Bind<IAutoMovieModelAnchor> = {
      part: "trunk",
      axes: "model",
      offset: {
        x: lengthOf(times(x, times(build.legInset, build.trunkRadius))),
        y: lengthOf(times(-1, build.trunkRadius)),
      },
    };
    parts.push(
      {
        id: tibia,
        color: colors.legs,
        shape: {
          type: "strut",
          radius: leg,
          // The rest of the tibiotarsus shows below the belly, above the bare tarsus.
          from: {
            ...belly,
            turn: { x: build.tibiaSlope },
            reach: { y: lengthOf(times(build.tibiaHidden, times(build.tibiotarsus, bone))) },
          },
          to: {
            ...belly,
            turn: { x: build.tibiaSlope },
            reach: { y: lengthOf(times(less(build.tibiaHidden, 1), times(build.tibiotarsus, bone))) },
          },
        },
      },
      {
        id: shank,
        color: colors.legs,
        shape: {
          type: "strut",
          radius: leg,
          from: {
            part: tibia,
            align: { y: "max" },
            axes: "model",
            turn: { x: times(-1, build.tarsusSlope) },
            reach: { y: lengthOf(times(-1, times(build.tarsometatarsus, bone))) },
          },
          to: { part: tibia, align: { y: "max" } },
        },
      },
      {
        id: toes,
        color: colors.legs,
        shape: {
          type: "box",
          width: lengthOf(times(2, build.legRadius)),
          height: leg,
          depth: lengthOf(times(build.middleToe, bone)),
        },
      },
    );
    connections.push({
      parent: { part: shank, align: { y: "min" }, axes: "model", turn: {} },
      child: { part: toes, align: { y: "max", z: "min" } },
    });
    const lateral = { x: 1, y: 0, z: 0 } as const;
    joints.push(
      {
        id: `${side}Knee`,
        kind: "ball",
        at: { part: tibia, align: { y: "min" } },
        lateral,
        flexion: either(times(0.5, build.kneeFlexion)),
        abduction: either(times(0.5, build.kneeAbduction)),
        twist: either(times(0.5, build.kneeTwist)),
        rides: null,
        carries: [tibia],
      },
      {
        id: `${side}Hock`,
        kind: "ball",
        at: { part: tibia, align: { y: "max" } },
        lateral,
        // From the straight leg, which lies both slopes from rest.
        flexion: {
          least: less(plus(build.tibiaSlope, build.tarsusSlope), build.hockFlexion),
          most: plus(build.tibiaSlope, build.tarsusSlope),
        },
        // No sideways travel of a bird's ankle was found in numbers: locked.
        abduction: either(0),
        twist: either(times(0.5, build.hockTwist)),
        carries: [shank],
      },
      {
        id: `${side}Foot`,
        kind: "ball",
        at: { part: shank, align: { y: "min" } },
        lateral,
        // A hinge: no measured range of a bird's toes was found.
        flexion: either(build.toeTurn),
        abduction: either(0),
        twist: either(0),
        carries: [toes],
      },
    );
    contacts.push({
      id: `${side}Sole`,
      end: `${side}Foot`,
      at: {
        part: toes,
        align: { y: "min", z: "min" },
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: lateral },
      },
      chain: [`${side}Knee`, `${side}Hock`, `${side}Foot`],
    });

    const armWing: string = `${side}-arm-wing`;
    const handWing: string = `${side}-hand-wing`;
    const shoulder = {
      part: "trunk",
      axes: "model" as const,
      offset: {
        x: lengthOf(times(x, times(build.shoulderInset, build.trunkRadius))),
        y: lengthOf(times(build.shoulderRise, build.trunkRadius)),
        z: lengthOf(build.shoulderAhead),
      },
    };
    const out = { x, y: 0, z: 0 };
    parts.push(
      {
        id: armWing,
        color: colors.plumage,
        shape: { type: "box", width: arm, height: thickness, depth: armChord },
      },
      {
        id: handWing,
        color: colors.primaries,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: lead },
            { x: hand(x), y: tipLead },
            { x: hand(x), y: difference(tipLead, tipChord) },
            { x: 0, y: scaled(-1, aft) },
          ],
          holes: [],
          depth: thickness,
        },
      },
    );
    connections.push(
      {
        parent: {
          ...shoulder,
          reach: { z: lead },
        },
        child: { part: armWing, align: { x: inner, z: "max" } },
      },
      {
        // One thickness under the arm wing, as the primaries tuck beneath the secondaries.
        parent: {
          part: armWing,
          align: { x: outer, z: "max" },
          offset: {
            y: lengthOf(times(-1, build.wingThickness)),
            z: spanOf(times(-1, leadShare)),
          },
          turn: { x: 90 },
        },
        child: { part: handWing },
      },
    );
    joints.push(
      {
        id: `${side}Shoulder`,
        kind: "hinge",
        at: { ...shoulder, facing: { out: { x: 0, y: 0, z: x }, along: out } },
        travel: build.stroke,
        reverse: build.stroke,
        carries: [armWing],
      },
      {
        id: `${side}Wrist`,
        kind: "hinge",
        at: {
          part: armWing,
          align: { x: outer, z: "max" },
          offset: { z: spanOf(times(-1, leadShare)) },
          facing: { out: { x: 0, y: x, z: 0 }, along: out },
        },
        travel: build.tuck,
        carries: [handWing],
      },
    );
  }
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeBird.Affordance, Dim> = {
    type: "model",
    location: params.location,
    id: params.id ?? "bird",
    name: "bird",
    draw: {
      ...draw,
      clauses: [
        ...(draw.clauses ?? []),
        {
          enabled: times(
            less(1, { operator: ">", left: 90, right: build.tuck }),
            less(1, { operator: ">", left: 90, right: build.stroke }),
          ),
          constraints: [{
            terms: { length: clearance },
            minimum: 0,
            reason: "The arm falls short of the designed belly clearance for a full fold and downstroke.",
          }],
        },
      ],
    },
    stands: true,
    parts: parts.map((part) => ({ roughness: 0.8, ...part })),
    connections,
    fits: [
      { parts: ["trunk", "breast", "rump"], depth: radius },
      { parts: ["breast", "neck"], depth: radius },
      { parts: ["head", "neck"], depth: head },
      {
        parts: ["head", "bill"],
        depth: larger(
          lengthOf(build.billRadius),
          lengthOf(plus(times(less(1, build.billRoot), build.headRadius), build.billRadius)),
        ),
      },
      {
        parts: ["rump", "tail"],
        depth: larger(thickness, lengthOf(times(less(1, build.tailRoot), build.trunkRadius))),
      },
      ...SIDES.flatMap(([side]) => [
        {
          parts: ["trunk", `${side}-tibiotarsus`],
          depth: lengthOf(
            plus(times(build.tibiaHidden, times(build.tibiotarsus, bone)), build.legRadius),
          ),
        },
        {
          parts: [
            `${side}-tibiotarsus`,
            `${side}-tarsometatarsus`,
            `${side}-toes`,
          ],
          depth: leg,
        },
        {
          parts: ["trunk", "breast", `${side}-arm-wing`],
          depth: larger(
            thickness,
            lengthOf(times(less(1, build.shoulderInset), build.trunkRadius)),
          ),
        },
      ]),
    ],
    joints,
    rig: stateLeggedRig<Dim>({
      contacts,
      joints,
      sites: [],
      feet: SIDES.map(([side]) => `${side}Foot`),
      paired: PAIRS,
      hangs: true,
    }),
    physics: { mass, material: "skin", acoustic: "soft" },
  };
  if (params.detail !== "high") return model;
  const bill: Bind<number> = lengthOf(
    plus(build.bill, times(less(1, build.billRoot), build.headRadius)),
  );
  const billRing = (
    at: number,
    width: number,
    depth: number,
  ): AutoMovieArchetypeSketch.ISection<Dim> =>
    AutoMovieArchetypeSketch.section(scaled(at, bill), [
      { point: [lengthOf(times(width, build.billRadius)), 0] },
      { point: [0, lengthOf(times(depth, build.billRadius))] },
      { point: [lengthOf(times(times(-1, width), build.billRadius)), 0] },
      { point: [0, lengthOf(times(times(-1, depth), build.billRadius))] },
    ]);
  // Flat facing surfaces meet along the entire shared chord. Their plane
  // contains a point on the wrist axis, so the layers stay in contact as
  // the hand rotates. Only the exposed face arches away from the join.
  const feather = (
    station: Bind<number>, front: Bind<number>, chord: Bind<number>, face: 1 | -1,
    depth: number,
  ): AutoMovieArchetypeSketch.ISection<Dim> => {
    const flat = scaled(times(face, 0.5), thickness);
    // Separate the contact and exposed faces at both edges. A knife edge
    // would give two opposing faces the same vertex normal.
    const edge = scaled(times(face, less(0.5, times(0.5, depth))), thickness);
    const crown = scaled(times(face, less(0.5, depth)), thickness);
    const outline = [
      { point: [front, flat], corner: true },
      { point: [front, edge], corner: true },
      { point: [difference(front, scaled(0.5, chord)), crown] },
      { point: [difference(front, chord), edge], corner: true },
      { point: [difference(front, chord), flat], corner: true },
    ] satisfies AutoMovieArchetypeSketch.ISection<Dim>["outline"];
    return AutoMovieArchetypeSketch.section(station, face < 0 ? outline : outline.reverse());
  };
  return AutoMovieArchetypeDetail.apply(model, {
    detail: params.detail,
    drawings: [
      {
        part: "bill",
        form: AutoMovieArchetypeSketch.loft([
          billRing(-0.5, 1, 1), billRing(-0.15, 0.95, 0.84),
          billRing(0.28, 0.52, 0.45), billRing(0.5, 0.1, 0.12),
        ]),
      },
      ...SIDES.flatMap(([side, x]) => {
        const inner = [
          feather(scaled(times(-0.5, x), arm), scaled(0.5, armChord), armChord, -1, 1),
          feather(0, scaled(0.5, armChord), scaled(1.08, armChord), -1, 1),
          feather(scaled(times(0.5, x), arm), scaled(0.5, armChord), armChord, -1, 1),
        ];
        const rootChord = sum(lead, aft);
        const between = (a: Bind<number>, b: Bind<number>) => sum(scaled(0.4, a), scaled(0.6, b));
        const outer = [
          feather(0, lead, rootChord, 1, 1),
          feather(scaled(0.6, hand(x)), between(lead, tipLead), between(rootChord, tipChord), 1, 0.76),
          feather(hand(x), tipLead, tipChord, 1, 0.36),
        ];
        // The hand wing turns 90 degrees around X below the arm wing.
        const origin = { x: 0, y: 0, z: 0 };
        return [
          {
            part: `${side}-arm-wing`,
            form: AutoMovieArchetypeSketch.loft(x > 0 ? inner : inner.reverse(), {
              type: "straight", origin, u: { x: 0, y: 0, z: 1 }, v: { x: 0, y: 1, z: 0 },
            }),
          },
          {
            part: `${side}-hand-wing`,
            form: AutoMovieArchetypeSketch.loft(x > 0 ? outer : outer.reverse(), {
              type: "straight", origin, u: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: -1 },
            }),
          },
        ];
      }),
    ],
  });
}
type Ratio = IAutoMovieModelDeclaration.IExpression<never>;
type Dim = AutoMovieArchetypeBird.Dimension;

type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

/** As far one way from rest as the other, degrees. */
function either(degrees: Ratio): Bind<IAutoMovieRigRange> {
  return { least: scaled(-1, degrees), most: degrees };
}

/** Each joint on the left with its counterpart on the right, and the soles. The foot is also an end. */
const PAIRS = [
  ["leftKnee", "rightKnee"],
  ["leftHock", "rightHock"],
  ["leftFoot", "rightFoot"],
  ["leftSole", "rightSole"],
  ["leftShoulder", "rightShoulder"],
  ["leftWrist", "rightWrist"],
] as const;

/** Each side, its sense along X and the ends of its arm wing. */
const SIDES = [
  ["left", 1, "min", "max"],
  ["right", -1, "max", "min"],
] as const;
