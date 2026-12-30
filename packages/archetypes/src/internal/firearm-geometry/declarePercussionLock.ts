import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { larger } from "../authored-measures/larger";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import type { IPercussionLockSizes } from "./IPercussionLockSizes";
import { declareOpenBarrel } from "./declareOpenBarrel";

/**
 * A percussion lock on the right of the breech, toward `-X`, and the ramrod
 * under the barrel: the nipple a cap sits on and the side hammer, which rests
 * with its nose on it and is drawn back by the thumb on its spur. The sear
 * catches the cocked hammer until the gun's joint `trigger` lets it go. The rod
 * draws forward until its tail leaves the pipe.
 *
 * @param breech The breech's place along the gun.
 * @param sizes Its sizes.
 * @param colors The colors of its parts and of a cap.
 * @param rod The ramrod's length, from the muzzle back, and its line below the
 *   barrel's.
 * @param cap Whether a cap sits on the nipple.
 * @param freed The last travel of `trigger` at which the sear holds, metres.
 */
export function declarePercussionLock(
  breech: Measure,
  sizes: Readonly<IPercussionLockSizes>,
  colors: Readonly<Record<"lock" | "cap", string>>,
  rod: Readonly<{ length: Measure; below: Measure }>,
  cap: boolean,
  freed: Measure,
): IFirearmMechanism<AutoMovieArchetypeStagePercussionRifle.Lock, Dimension> {
  const steel: string = colors.lock;
  const pivot = {
    part: null,
    offset: {
      x: scaled<never>(-1, sizes.side),
      y: scaled<never>(-1, sizes.pivotDrop),
      z: difference<Dimension>(breech, sizes.pivotBack),
    },
  } as const;
  const head = {
    part: null,
    offset: { x: scaled<never>(-1, sizes.side), y: sizes.head, z: difference<Dimension>(breech, sizes.headBack) },
  } as const;
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 0, y: 0, z: 1 } },
  } as const;
  const top = { part: "nipple", align: { y: "max" } } as const;
  // A cap's closed end stands over the nipple, and the hammer rests on it.
  const crown = cap ? scaled<Dimension>(2, sizes.cap) : 0;
  const bore = sum<Dimension>(sizes.nipple, scaled<Dimension>(0.5, sizes.cap));
  const caps: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[] = cap
    ? [
        {
          id: "cap",
          color: colors.cap,
          shape: {
            type: "tube",
            stations: [
              {
                y: scaled<Dimension>(-0.5, sizes.nippleHeight),
                outer: sum<Dimension>(bore, sizes.cap),
                inner: bore,
              },
              { y: 0, outer: sum<Dimension>(bore, sizes.cap), inner: bore },
              { y: sizes.cap, outer: sum<Dimension>(bore, sizes.cap) },
              { y: crown, outer: sum<Dimension>(bore, sizes.cap) },
            ],
          },
        },
      ]
    : [];
  return {
    parts: [
      {
        id: "nipple",
        color: steel,
        shape: {
          type: "cylinder",
          radius: sizes.nipple,
          height: sizes.nippleHeight,
        },
      },
      ...caps,
      {
        id: "hammer",
        color: steel,
        shape: { type: "strut", radius: sizes.hammer, from: pivot, to: head },
      },
      {
        id: "hammer-nose",
        color: steel,
        shape: {
          type: "strut",
          radius: sizes.hammer,
          from: head,
          to: { ...top, offset: { y: crown } },
        },
      },
      {
        id: "hammer-spur",
        color: steel,
        shape: {
          type: "strut",
          radius: sizes.spur,
          from: head,
          to: {
            part: null,
            offset: {
              x: scaled<never>(-1, sizes.side),
              y: sum<Dimension>(sizes.head, sizes.spurRise),
              z: difference<Dimension>(difference<Dimension>(breech, sizes.headBack), sizes.spurBack),
            },
          },
        },
      },
      {
        id: "ramrod",
        color: steel,
        shape: {
          type: "strut",
          radius: sizes.rod,
          from: { ...muzzle, offset: { y: scaled<Dimension>(-1, rod.below), z: scaled<Dimension>(-1, rod.length) } },
          to: { ...muzzle, offset: { y: scaled<Dimension>(-1, rod.below) } },
        },
      },
      declareOpenBarrel<Dimension>(
        "pipe",
        steel,
        sum<Dimension>(sum<Dimension>(sizes.rod, sizes.play), sizes.pipe),
        sum<Dimension>(sizes.rod, sizes.play),
        sizes.pipeLength,
      ),
    ],
    fits: [
      {
        parts: ["hammer", "hammer-nose", "hammer-spur"],
        depth: larger(sizes.hammer, sizes.spur),
      },
      {
        parts: ["hammer-nose", cap ? "cap" : "nipple"],
        depth: sizes.hammer,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            x: scaled<never>(-1, sizes.nippleSide),
            y: sizes.nippleFoot,
            z: sum<Dimension>(breech, sizes.nippleAhead),
          },
        },
        child: { part: "nipple", align: { y: "min" } },
      },
      ...(cap ? [{ parent: top, child: { part: "cap" } }] : []),
      {
        parent: {
          ...muzzle,
          offset: { y: scaled<Dimension>(-1, rod.below), z: difference<Dimension>(scaled<never>(-1, sizes.pipeBack), sizes.pipeLength) },
        },
        child: { part: "pipe" },
      },
    ],
    joints: [
      {
        id: "cock",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: sizes.cock,
        carries: ["hammer", "hammer-nose", "hammer-spur"],
        rides: null,
      },
      {
        id: "ramrod",
        kind: "slider",
        at: {
          part: "ramrod",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: difference<Dimension>(rod.length, sizes.pipeBack),
        carries: ["ramrod"],
        rides: null,
      },
    ],
    sites: [
      { id: "nipple", at: top },
      {
        id: "hammer",
        at: {
          part: "hammer-spur",
          align: { y: "max" },
          axes: "model",
          offset: { y: sizes.spur },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    rig: {
      couplings: [caughtUntil("cock", "trigger", freed, [sizes.cock])],
    },
  };
}

type Dimension = StagePeriodGunConstructionDimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;
