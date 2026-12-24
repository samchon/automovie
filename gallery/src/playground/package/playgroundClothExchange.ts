import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieError,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playgroundEntityPlan } from "./playgroundEntityPlan";

/** The two readers produced by the staged cloth exchange. */
interface IClothExchange {
  prop: playgroundEntityPlan.IPlan;
  at: (seconds: number) => IAutoMovieRenderSoftPropFrame;
}

/** Stage the fabric panel against its authored contact fixture via the compiler SDK. */
export function playgroundClothExchange(
  textile: IPlacedModel,
  fixture: IPlacedModel,
  velocity: IAutoMovieVector3,
  end: number,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<IClothExchange, IAutoMovieError, null> {
  const cloth = textile.object;
  const capsule = fixture.object;
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  let attempt;
  try {
    attempt = PlaygroundConstraintRefusal.located(
      session.motion.physics.prepareClothExchange({
        subject: cloth.subject,
        textile: {
          model: textile.model,
          placement: playgroundEntityPlan.placement(cloth),
        },
        prop: {
          subject: capsule.subject,
          model: fixture.model,
          placement: playgroundEntityPlan.placement(capsule),
          velocity,
        },
        end,
      }),
      cloth.subject,
    );
  } finally {
    if (owned) session.close();
  }
  if (!attempt.success) return { ...attempt, value: null };
  const { prop: reader, readCloth } = attempt.value;
  const driven: ReadonlySet<string> = new Set(reader.drivenParts);
  const prop: playgroundEntityPlan.IPlan = {
    start: reader.start,
    end: reader.end,
    instants: reader.instants,
    at: (seconds: number): playgroundEntityPlan.ISample => {
      const sampled = reader.read(seconds);
      if (!sampled.success)
        throw new Error(sampled.errors.map((error) => error.reason).join("\n"));
      return {
        root: sampled.value.root,
        parts: driven.size === 0
          ? []
          : sampled.value.parts.filter((part) => driven.has(part.id)),
      };
    },
  };
  const at = (seconds: number): IAutoMovieRenderSoftPropFrame => {
    const sampled = readCloth(seconds);
    if (!sampled.success)
      throw new Error(sampled.errors.map((error) => error.reason).join("\n"));
    return sampled.value;
  };
  return { ...attempt, value: { prop, at } };
}

/** A placed fixture and the native model prepared for it. */
interface IPlacedModel {
  object: IPlaygroundComposition.IObject;
  model: SceneArchetype.Model;
}
