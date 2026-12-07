import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanHandSideReflect } from "../../hand/hand-side/humanHandSideReflect";
import { humanHandSideSidedFrame } from "../../hand/hand-side/humanHandSideSidedFrame";
import { HUMAN_HAND_VECTOR_TWO_PI } from "../../hand/hand-vector/HUMAN_HAND_VECTOR_TWO_PI";
import { humanHandVectorMean } from "../../hand/hand-vector/humanHandVectorMean";
import { humanLimbFrame } from "../../kinematics/limb-frame/humanLimbFrame";
import { humanLimbFrameCarry } from "../../kinematics/limb-frame/humanLimbFrameCarry";
import { humanLimbFrameLayer } from "../../kinematics/limb-frame/humanLimbFrameLayer";
import { HUMAN_ARM_PRIOR_PRIOR } from "../arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * The chain of a side.
 *
 * @param law The arm's sections in the left frame.
 * @param sign 1 for the left, -1 for the right.
 * @returns The chain.
 */
export function humanArmLayersOf(
  law: IAutoMovieHumanArmLaw,
  side: "left" | "right",
  sign: 1 | -1,
): IAutoMovieLoftChain {
  const prior: IAutoMovieHumanArmPrior.IArm =
    HUMAN_ARM_PRIOR_PRIOR.arm;
  const order: number = prior.order;
  const phases: number[] = Array.from(
    { length: order },
    (_: unknown, m: number): number =>
      (HUMAN_HAND_VECTOR_TWO_PI * m) / order,
  );

  // The in-plane axis carried down from the level shoulder ring.
  const layers: number[] = law.layers;
  const top: number = layers[layers.length - 1]!;
  const bottom: number = layers[0]!;
  const grid: IOfGridItem[] = [{ q: top, n: law.normal(top), u: [1, 0, 0] }];
  for (let q: number = top - CARRY; q > bottom - 2 * CARRY; q -= CARRY) {
    const last: IOfLast = grid[grid.length - 1]!;
    const n: Vec3 = law.normal(q);
    grid.push({ q, n, u: humanLimbFrameCarry(last.u, last.n, n) });
  }
  function axisAt(q: number, n: Vec3): Vec3 {
    const i: number = Math.min(
      grid.length - 1,
      Math.max(0, Math.floor((top - q) / CARRY)),
    );
    const g: { q: number; n: Vec3; u: Vec3 } = grid[i]!;
    return humanLimbFrameCarry(g.u, g.n, n);
  }

  // A section in its own frame, its origin the centre of its ring.
  function sample(q: number): IOfSampleResult {
    const section: IAutoMovieHumanArmLaw.ISection = law.prepareSection(q);
    const points: Vec3[] = phases.map(section.point);
    const n: Vec3 = section.normal;
    const c: Vec3 = [
      humanHandVectorMean(points, 0),
      humanHandVectorMean(points, 1),
      humanHandVectorMean(points, 2),
    ];
    const o: Vec3 = AutoMovieEngineSolidVector.sub(
      c,
      AutoMovieEngineSolidVector.scale(
        n,
        AutoMovieEngineSolidVector.dot(
          AutoMovieEngineSolidVector.sub(c, section.anchor),
          n,
        ),
      ),
    );
    return {
      ring: points,
      frame: humanLimbFrame(o, n, axisAt(q, n)),
    };
  }
  const samples: IOfSample[] = layers.map(sample);
  const stations: number[] = [0];
  for (let k: number = 1; k < samples.length; k++)
    stations.push(
      stations[k - 1]! +
        AutoMovieEngineSolidVector.norm(
          AutoMovieEngineSolidVector.sub(
            samples[k]!.frame.origin,
            samples[k - 1]!.frame.origin,
          ),
        ),
    );

  const made: IAutoMovieLoftChain.ILayer[] = layers.map(
    (q: number, k: number): IAutoMovieLoftChain.ILayer => {
      const own: IOfOwn = samples[k]!;
      function at(dq: number): IAutoMovieHumanLimbFrame.ISample {
        const s: { ring: Vec3[]; frame: IAutoMovieLoftSectionFrame } = sample(
          q + dq,
        );
        const step: number = AutoMovieEngineSolidVector.norm(
          AutoMovieEngineSolidVector.sub(s.frame.origin, own.frame.origin),
        );
        return {
          station: stations[k]! + Math.sign(dq) * step,
          frame: humanHandSideSidedFrame(s.frame, sign),
          ring: humanHandSideReflect(s.ring, sign),
        };
      }
      return humanLimbFrameLayer(
        {
          station: stations[k]!,
          frame: humanHandSideSidedFrame(own.frame, sign),
          ring: humanHandSideReflect(own.ring, sign),
        },
        at(-SLOPE_STEP),
        at(SLOPE_STEP),
        order,
      );
    },
  );

  return {
    name: `arm.${side}`,
    basis: "spline",
    order,
    samples: prior.samples,
    rule: prior.rule,
    layers: made,
  };
}

/**
 * Parameter step of the carried frame.
 */
const CARRY: number = 0.5;

/**
 * Parameter step of a layer's slopes.
 */
const SLOPE_STEP: number = 0.05;

interface IOfGridItem {
  q: number;
  n: Vec3;
  u: Vec3;
}

interface IOfLast {
  q: number;
  n: Vec3;
  u: Vec3;
}

interface IOfSampleResult {
  ring: Vec3[];
  frame: IAutoMovieLoftSectionFrame;
}

interface IOfSample {
  ring: Vec3[];
  frame: IAutoMovieLoftSectionFrame;
}

interface IOfOwn {
  ring: Vec3[];
  frame: IAutoMovieLoftSectionFrame;
}

type Vec3 = AutoMovieVector3Tuple;
