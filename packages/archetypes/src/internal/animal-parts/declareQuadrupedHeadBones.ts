import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IBoneTree } from "../part-templates/IBoneTree";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { domedRod } from "../part-templates/domedRod";
import { splayedFrame } from "../part-templates/splayedFrame";
import { turnedFrame } from "../part-templates/turnedFrame";
import type { QuadrupedJoint } from "../quadruped-anatomy/QuadrupedJoint";
import { EQUID_AIMS } from "../tack/EQUID_AIMS";
import { ANIMAL_FLESH_DENSITY } from "./ANIMAL_FLESH_DENSITY";
import type { IQuadrupedEar } from "./IQuadrupedEar";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { QUADRUPED_RUMP_LEAN } from "./QUADRUPED_RUMP_LEAN";
import { barTowards } from "./barTowards";
import { declareQuadrupedAxes } from "./declareQuadrupedAxes";
import { pointAgainst } from "./pointAgainst";

type Measure = IStandingBodies.Measure;

/** Smoothly tapered neck profile for high-detail quadrupeds. */
const NECK_DRESS = turnedForm([
  [0.92, 0],
  [1, 0.12],
  [0.97, 0.5],
  [0.9, 0.84],
  [0.72, 0.95],
  [0.2, 1],
]);

/** Tapered skull-to-muzzle profile for high-detail quadruped heads. */
const HEAD_DRESS = turnedForm([
  [0.78, 0],
  [1, 0.18],
  [0.95, 0.44],
  [0.82, 0.74],
  [0.7, 0.92],
  [0.42, 0.98],
  [0.15, 1],
]);

/**
 * The neck, the head with its jaw, upper lip, nostrils and ears, and the three bars of the
 * tail. `+Y` of each runs along its bar and `+Z` of the head points under the chin.
 */
export function declareQuadrupedHeadBones(
  figure: IQuadrupedFigure,
  input: IQuadrupedPartInput,
): IBoneTree["bones"] {
  const { neck, head, tail, barrel, dock } = figure;
  const { body, joints, ranges, material } = input;
  const { jaw, lip, nostrils, ears: plates } = body.head;
  const aims = { ...EQUID_AIMS, ...input.aims };
  const coat = material !== undefined ? { material } : {};
  const flesh = {
    ...coat,
    weight: { type: "density", kgPerM3: ANIMAL_FLESH_DENSITY },
  } as const;
  /** The pieces inside the head's outline, which weigh nothing beside it. */
  const inner = { ...coat, weight: { type: "drawing" } } as const;
  const axes = (
    bone: Exclude<AutoMovieArchetypeQuadrupedBody.Bone, "trunk">,
    joint: QuadrupedJoint,
    lean: Measure,
    above: Measure,
  ): IBoneTree.IBone["axes"] =>
    declareQuadrupedAxes(
      bone,
      bone === "rightEar",
      { ...joints[joint], ...ranges?.[bone] },
      lean,
      above,
    );
  /** A bar inside the head from a share of its length to the nose. */
  const along = (
    share: number,
    size: number,
    side: 1 | -1,
  ): Pick<IBoneTree.IBone, "at" | "solids"> => ({
    at: [0, M.times(share, head.length), M.times(side * (1 - size), head.radius)],
    solids: {
      bar: {
        shape: domedRod(M.times(1 - share, head.length), M.times(size, head.radius)),
        ...inner,
      },
    },
  });
  const ear: IQuadrupedEar | undefined = plates !== undefined
    ? declarePlate(figure, plates, input.earLength)
    : input.ears?.(figure);
  // An ear that points level or down hangs, however it is stated.
  const hangs: QuadrupedJoint =
    plates !== undefined && plates.direction.y > 0 ? "ear" : "hangingEar";
  const pair = ([bone, side]: readonly ["leftEar" | "rightEar", 1 | -1]): [
    string,
    IBoneTree.IBone,
  ] => {
    const { root: [x, y, z], lean, splay, solid } = ear!;
    return [
      bone,
      {
        parent: "head",
        at: pointAgainst(head.lean, [M.times(side, x), y, z]),
        turn: splayedFrame(M.less(lean, head.lean), M.times(-side, splay)),
        axes: axes(bone, hangs, lean, head.lean),
        solids: { ear: { ...solid, ...flesh } },
      },
    ];
  };

  return {
    neck: {
      parent: "trunk",
      at: [0, figure.neckRoot, M.times(0.5, barrel.trunk)],
      turn: turnedFrame("x", neck.lean),
      axes: axes("neck", "neck", neck.lean, 0),
      solids: { bar: { shape: domedRod(neck.length, neck.radius), ...flesh, drawing: NECK_DRESS } },
      ports: { leadMount: { at: [0, M.times(0.5, neck.length), 0] } },
      sites: {
        aimNeck: {
          at: [0, M.times(aims.aimNeck, neck.length), 0],
          surface: { type: "point" },
        },
      },
    },
    head: {
      parent: "neck",
      at: [0, neck.length, 0],
      turn: turnedFrame("x", M.less(head.lean, neck.lean)),
      axes: axes("head", "head", head.lean, neck.lean),
      solids: {
        bar: { shape: domedRod(head.length, head.radius), ...flesh, drawing: HEAD_DRESS },
        ...(nostrils === undefined
          ? {}
          : Object.fromEntries(
              (["left", "right"] as const).map((side) => {
                // On the nose cap, out to the side and a little back from its tip.
                const reach: number = (1 - nostrils.radius)
                  / Math.sqrt(1 + (1 - nostrils.back) * (1 - nostrils.back));
                return [
                  `${side}Nostril`,
                  {
                    shape: { type: "sphere", radius: M.times(nostrils.radius, head.radius) },
                    at: [
                      M.times(side === "left" ? reach : -reach, head.radius),
                      M.plus(head.length, M.times((1 - nostrils.back) * reach, head.radius)),
                      0,
                    ],
                    ...inner,
                  } as const,
                ];
              }),
            )),
      },
      ports: { headgearMount: {} },
      sites: {
        poll: {
          at: [0, 0, M.times(-1, head.radius)],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "point" },
        },
        // A fitted halter's seat is laid on it, `+Y` along the head.
        headgear: { surface: { type: "point" } },
        muzzle: {
          at: [0, M.plus(head.length, head.radius), 0],
          surface: { type: "point" },
        },
        aimHead: {
          at: [0, M.times(aims.aimHead, head.length), 0],
          surface: { type: "point" },
        },
      },
    },
    ...(jaw === undefined
      ? {}
      : {
          jaw: {
            parent: "head",
            ...along(jaw.hinge, jaw.radius, 1),
            axes: axes("jaw", "jaw", head.lean, head.lean),
          },
        }),
    ...(lip === undefined
      ? {}
      : {
          lip: {
            parent: "head",
            ...along(lip.root, lip.radius, -1),
            axes: axes("lip", "lip", head.lean, head.lean),
          },
        }),
    ...(ear === undefined
      ? {}
      : Object.fromEntries(([["leftEar", 1], ["rightEar", -1]] as const).map(pair))),
    ...Object.fromEntries(
      AutoMovieArchetypeQuadrupedBody.TAIL.map((bone, k): [string, IBoneTree.IBone] => [
        bone,
        {
          ...(k === 0
            ? {
                parent: "hindquarters",
                at: [0, dock.behind, dock.above],
                turn: turnedFrame("x", M.less(tail.lean, QUADRUPED_RUMP_LEAN)),
              }
            : {
                parent: AutoMovieArchetypeQuadrupedBody.TAIL[k - 1]!,
                at: [0, tail.length, 0],
              }),
          axes: axes(bone, "tail", tail.lean, k === 0 ? QUADRUPED_RUMP_LEAN : tail.lean),
          solids: { bar: { shape: domedRod(tail.length, tail.radius), ...flesh } },
        },
      ]),
    ),
  };
}

/**
 * An ear stated as a plate that leaves the skull 45 degrees out from the poll, so deep that
 * the corners of its foot stay inside the skull.
 */
function declarePlate(
  { head, withers }: IQuadrupedFigure,
  {
    length,
    width,
    plateThickness,
    direction: { x, y, z },
  }: NonNullable<IQuadrupedPartInput["body"]["head"]["ears"]>,
  stated: Measure | undefined,
): IQuadrupedEar {
  const tall = (share: number): Measure => M.times(share, withers);
  const height: Measure = stated ?? tall(length);
  const diagonal: number = Math.sqrt(width * width + plateThickness * plateThickness);
  const out: Measure = M.times(Math.SQRT1_2, M.less(head.radius, tall(diagonal / 2)));
  return {
    root: [out, out, 0],
    lean: barTowards(y, z).lean,
    splay: M.arcsine(x / Math.sqrt(x * x + y * y + z * z)),
    solid: {
      shape: {
        type: "box",
        width: tall(width),
        height,
        depth: tall(plateThickness),
      },
      at: [0, M.times(0.5, height), 0],
    },
  };
}
