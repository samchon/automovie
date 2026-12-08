import {
  AutoMovieEngineLoftPoint,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanSegmentFrameAbout } from "../../kinematics/segment-frame/humanSegmentFrameAbout";
import { humanSegmentFrameMatrix } from "../../kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "../../kinematics/segment-frame/humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "../../kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameTranspose } from "../../kinematics/segment-frame/humanSegmentFrameTranspose";
import { HUMAN_F1_NEUTRAL_SHOULDER_BIN } from "./HUMAN_F1_NEUTRAL_SHOULDER_BIN";
import { HUMAN_F1_NEUTRAL_SHOULDER_GAP_MM } from "./HUMAN_F1_NEUTRAL_SHOULDER_GAP_MM";

/**
 * The humerus's neutral rotation on the thorax.
 *
 * @param placed The assembly the neutral's skin is built at, the arm straight
 *   below its shoulder and the shoulder and the hip on their reference mounts.
 * @param hip The hip's rotation on the pelvis at the neutral.
 * @param layer Station pitch of the sampled rings, mm.
 * @returns The abduction as a rotation in the thorax's axes.
 */
export function humanF1NeutralShoulderRotation(
  placed: IAutoMovieHumanF1.IAssembly,
  hip: AutoMovieMatrix3Tuple,
  layer: number,
): AutoMovieMatrix3Tuple {
  const humerus: IAutoMovieHumanSegmentFrame = placed.frames.get("humerus")!;
  const thorax: IAutoMovieHumanSegmentFrame = placed.frames.get("thorax")!;
  const femur: IAutoMovieHumanSegmentFrame = placed.frames.get("femur")!;
  const turn: AutoMovieMatrix3Tuple = humanSegmentFrameMultiply(
    humanSegmentFrameMatrix(placed.frames.get("pelvis")!),
    humanSegmentFrameMultiply(
      hip,
      humanSegmentFrameTranspose(humanSegmentFrameMatrix(femur)),
    ),
  );
  const turned = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    AutoMovieEngineSolidVector.add(
      femur.origin,
      humanSegmentFrameMultiplyVector(
        turn,
        AutoMovieEngineSolidVector.sub(p, femur.origin),
      ),
    );

  // The arm below the elbow in its own frame, whose axes are the thorax's at the zero: how far it reaches toward the body in each bin.
  const reach: Map<string, number> = new Map();
  const arms: IAutoMovieHumanConicLoft.IFamily[] = [
    placed.body.arm,
    placed.body.hand,
    ...placed.digits
      .filter(
        ({ limb }: IAutoMovieHumanF1.IDigit): boolean => limb === "arm",
      )
      .map(
        ({
          family,
        }: IAutoMovieHumanF1.IDigit): IAutoMovieHumanConicLoft.IFamily =>
          family,
      ),
  ];
  const elbow: number = -humanSegmentFrameToLocal(
    humerus,
    placed.frames.get("forearm")!.origin,
  )[1];
  for (const family of arms)
    for (const p of skin(family, layer)) {
      const [x, y, z]: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
        humerus,
        p,
      );
      if (-y < elbow) continue;
      const bin: string = key(-y, x);
      reach.set(bin, Math.max(reach.get(bin) ?? -Infinity, -z));
    }

  // The body beside it, about the shoulder in the thorax's axes.
  let widest: number = 0;
  const beside = (p: AutoMovieVector3Tuple): void => {
    const [x, y, z]: AutoMovieVector3Tuple = humanSegmentFrameToLocalDirection(
      thorax,
      AutoMovieEngineSolidVector.sub(p, humerus.origin),
    );
    if (-y <= 0) return;
    for (const dy of [-1, 0, 1])
      for (const dx of [-1, 0, 1]) {
        const m: number | undefined = reach.get(
          key(
            -y + dy * HUMAN_F1_NEUTRAL_SHOULDER_BIN[0],
            x + dx * HUMAN_F1_NEUTRAL_SHOULDER_BIN[1],
          ),
        );
        if (m !== undefined) widest = Math.max(widest, (z + m + HUMAN_F1_NEUTRAL_SHOULDER_GAP_MM) / -y);
      }
  };
  skin(placed.body.trunk, layer).forEach(beside);
  skin(placed.body.leg, layer).map(turned).forEach(beside);
  return humanSegmentFrameAbout(0, -Math.asin(Math.min(1, widest)));
}

/** The bin of a depth and a place. */
function key(depth: number, forward: number): string {
  return `${Math.floor(depth / HUMAN_F1_NEUTRAL_SHOULDER_BIN[0])},${Math.floor(forward / HUMAN_F1_NEUTRAL_SHOULDER_BIN[1])}`;
}

/** A family's skin on its stored side, sampled on rings. */
function skin(
  family: IAutoMovieHumanConicLoft.IFamily,
  layer: number,
): AutoMovieVector3Tuple[] {
  const from: number = family.knots[0]!;
  const last: number = family.knots.at(-1)!;
  const to: number = family.tips?.[1]?.from ?? last;
  const count: number = Math.ceil((to - from) / layer);
  const stations: number[] = Array.from(
    { length: count + 1 },
    (_: unknown, k: number): number =>
      k === count ? to : from + ((to - from) * k) / count,
  );
  const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    { ...family, tips: undefined },
    stations,
  );
  if (loft.chain === null)
    throw new Error("neutral shoulder: " + family.name + " does not loft");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  return stations.flatMap((s: number): AutoMovieVector3Tuple[] => {
    const point: (phase: number) => AutoMovieVector3Tuple =
      AutoMovieEngineLoftPoint.sampler(chain, s);
    return Array.from(
      { length: PHASES },
      (_: unknown, k: number): AutoMovieVector3Tuple =>
        point((2 * Math.PI * k) / PHASES),
    ).filter((p: AutoMovieVector3Tuple): boolean => p[2] > 0);
  });
}

/** Phases of a sampled ring. */
const PHASES: number = 120;
