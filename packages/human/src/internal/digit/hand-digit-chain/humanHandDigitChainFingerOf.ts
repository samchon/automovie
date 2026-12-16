import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandSideReflect } from "../../hand/hand-side/humanHandSideReflect";
import { humanHandSideSidedFrame } from "../../hand/hand-side/humanHandSideSidedFrame";
import { humanLimbFrame } from "../../kinematics/limb-frame/humanLimbFrame";
import { humanLimbFrameCarry } from "../../kinematics/limb-frame/humanLimbFrameCarry";
import { humanLimbFrameLayer } from "../../kinematics/limb-frame/humanLimbFrameLayer";
import { humanDigitStationsOf } from "../digit-stations/humanDigitStationsOf";

/**
 * A digit's chain, its sections square to its line and their frames
 * carried along it from the root, from the tip up.
 */
export function humanHandDigitChainFingerOf(
  d: IAutoMovieHumanHandDigit,
  index: number,
  f: IAutoMovieHumanHandFinger,
  side: "left" | "right",
  sign: 1 | -1,
  across?: AutoMovieVector3Tuple,
): IAutoMovieLoftChain {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const source: IAutoMovieHumanArmPrior.IDigit = prior.digits[index]!;
  function at(s: number): Vec3 {
    return f.line.at(s);
  }
  function normalAt(s: number): Vec3 {
    return AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(
        at(Math.max(0, s - STEP)),
        at(Math.min(f.cap, s + STEP)),
      ),
    );
  }

  // The reference's section density is a floor: see the stations' rule.
  const kept: number[] = humanDigitStationsOf(
    f.first,
    f.cap,
    f.line.joints.slice(0, -1),
    f.windows,
  );

  // The in-plane axis carried from the root toward the tip.
  const root: number = kept[0]!;
  const rootNormal: Vec3 = normalAt(root);
  // Stations run proximally. The normal crossed with the transverse
  // direction therefore points toward the palm at the root.
  const rootAxis: Vec3 = across === undefined
    ? [...prior.through]
    : AutoMovieCoreVector3.normalizeTuple(
        AutoMovieCoreSolidVector.cross(rootNormal, across),
      );
  const grid: IFingerOfGridItem[] = [
    { s: root, n: rootNormal, u: rootAxis },
  ];
  for (
    let s: number = root + DIGIT_CARRY;
    s < f.cap + DIGIT_CARRY;
    s += DIGIT_CARRY
  ) {
    const last = grid[grid.length - 1]!;
    const n: Vec3 = normalAt(Math.min(f.cap, s));
    grid.push({ s, n, u: humanLimbFrameCarry(last.u, last.n, n) });
  }
  function axisAt(s: number): Vec3 {
    const i: number = Math.min(
      grid.length - 1,
      Math.max(0, Math.floor((s - root) / DIGIT_CARRY)),
    );
    const g = grid[i]!;
    return humanLimbFrameCarry(g.u, g.n, normalAt(s));
  }
  function sample(s: number): IFingerOfSampleResult {
    return {
      ring: f.ring(s),
      frame: humanLimbFrame(at(s), normalAt(s), axisAt(s)),
    };
  }

  // Stations from the tip up: the length of the centre line.
  const ordered: number[] = [...kept].reverse();
  const own = ordered.map(sample);
  const along: number[] = [0];
  for (let k: number = 1; k < own.length; k++)
    along.push(
      along[k - 1]! +
        AutoMovieCoreSolidVector.norm(
          AutoMovieCoreSolidVector.sub(
            own[k]!.frame.origin,
            own[k - 1]!.frame.origin,
          ),
        ),
    );
  const layers: IAutoMovieLoftChain.ILayer[] = ordered.map(
    (s: number, k: number): IAutoMovieLoftChain.ILayer => {
      const here = own[k]!;
      const mine: IAutoMovieHumanLimbFrame.ISample = {
        station: along[k]!,
        frame: humanHandSideSidedFrame(here.frame, sign),
        ring: humanHandSideReflect(here.ring, sign),
      };
      function at_(ds: number): IAutoMovieHumanLimbFrame.ISample {
        const t = sample(s + ds);
        return {
          station:
            along[k]! -
            Math.sign(ds) *
              AutoMovieCoreSolidVector.norm(
                AutoMovieCoreSolidVector.sub(
                  t.frame.origin,
                  here.frame.origin,
                ),
              ),
          frame: humanHandSideSidedFrame(t.frame, sign),
          ring: humanHandSideReflect(t.ring, sign),
        };
      }
      return humanLimbFrameLayer(
        mine,
        s + SLOPE_STEP <= f.cap ? at_(SLOPE_STEP) : mine,
        at_(-SLOPE_STEP),
        d.angles.length,
      );
    },
  );
  return {
    name: source.name.replace("{side}", side),
    basis: "spline",
    order: source.order,
    samples: source.samples,
    rule: "polar",
    layers,
  };
}

/**
 * Station step of a digit's carried frame, mm of the form.
 */
const DIGIT_CARRY: number = 0.25;

/**
 * Parameter step of a layer's slopes.
 */
const SLOPE_STEP: number = 0.05;

/**
 * Step of a tube's tangent, mm.
 */
const STEP: number = 0.2;

interface IFingerOfGridItem {
  s: number;
  n: Vec3;
  u: Vec3;
}

interface IFingerOfSampleResult {
  ring: Vec3[];
  frame: IAutoMovieLoftSectionFrame;
}

type Vec3 = AutoMovieVector3Tuple;
