import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanLimbFrame } from "./AutoMovieHumanLimbFrame";
import { AutoMovieHumanDigitStations } from "./AutoMovieHumanDigitStations";
import { AutoMovieHumanHandSide } from "./AutoMovieHumanHandSide";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
/**
 * A digit's chain: its sections square to its line and their frames carried
 * along it from the root, from the tip up.
 */
export namespace AutoMovieHumanHandDigitChain {
  /**
   * A digit's chain, its sections square to its line and their frames
   * carried along it from the root, from the tip up.
   */
  export function fingerOf(
    d: IAutoMovieHumanHandDigit,
    index: number,
    f: IAutoMovieHumanHandFinger,
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    const prior: IAutoMovieHumanArmPrior.IHandPrior =
      AutoMovieHumanArmPrior.PRIOR.hand;
    const source: IAutoMovieHumanArmPrior.IDigit = prior.digits[index]!;
    function at(s: number): Vec3 {
      return f.line.at(s);
    }
    function normalAt(s: number): Vec3 {
      return AutoMovieEngineVector3.normalizeTuple(
        AutoMovieEngineSolidVector.sub(
          at(Math.max(0, s - STEP)),
          at(Math.min(f.cap, s + STEP)),
        ),
      );
    }

    // The reference's section density is a floor: see the stations' rule.
    const kept: number[] = AutoMovieHumanDigitStations.of(
      f.first,
      f.cap,
      f.line.joints.slice(0, -1),
      f.windows,
    );

    // The in-plane axis carried from the root toward the tip.
    const root: number = kept[0]!;
    const grid: IFingerOfGridItem[] = [
      { s: root, n: normalAt(root), u: [...prior.through] },
    ];
    for (
      let s: number = root + DIGIT_CARRY;
      s < f.cap + DIGIT_CARRY;
      s += DIGIT_CARRY
    ) {
      const last = grid[grid.length - 1]!;
      const n: Vec3 = normalAt(Math.min(f.cap, s));
      grid.push({ s, n, u: AutoMovieHumanLimbFrame.carry(last.u, last.n, n) });
    }
    function axisAt(s: number): Vec3 {
      const i: number = Math.min(
        grid.length - 1,
        Math.max(0, Math.floor((s - root) / DIGIT_CARRY)),
      );
      const g = grid[i]!;
      return AutoMovieHumanLimbFrame.carry(g.u, g.n, normalAt(s));
    }
    function sample(s: number): IFingerOfSampleResult {
      return {
        ring: f.ring(s),
        frame: AutoMovieHumanLimbFrame.frame(at(s), normalAt(s), axisAt(s)),
      };
    }

    // Stations from the tip up: the length of the centre line.
    const ordered: number[] = [...kept].reverse();
    const own = ordered.map(sample);
    const along: number[] = [0];
    for (let k: number = 1; k < own.length; k++)
      along.push(
        along[k - 1]! +
          AutoMovieEngineSolidVector.norm(
            AutoMovieEngineSolidVector.sub(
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
          frame: AutoMovieHumanHandSide.sidedFrame(here.frame, sign),
          ring: AutoMovieHumanHandSide.reflect(here.ring, sign),
        };
        function at_(ds: number): IAutoMovieHumanLimbFrame.ISample {
          const t = sample(s + ds);
          return {
            station:
              along[k]! -
              Math.sign(ds) *
                AutoMovieEngineSolidVector.norm(
                  AutoMovieEngineSolidVector.sub(
                    t.frame.origin,
                    here.frame.origin,
                  ),
                ),
            frame: AutoMovieHumanHandSide.sidedFrame(t.frame, sign),
            ring: AutoMovieHumanHandSide.reflect(t.ring, sign),
          };
        }
        return AutoMovieHumanLimbFrame.layer(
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

  /*
   * Station step of a digit's carried frame, mm of the form.
   */
  const DIGIT_CARRY: number = 0.25;

  /*
   * Parameter step of a layer's slopes.
   */
  const SLOPE_STEP: number = 0.05;

  /*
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
}

type Vec3 = AutoMovieVector3Tuple;
