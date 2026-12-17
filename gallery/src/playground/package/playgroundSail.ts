import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionMovementEntity,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionSail } from "@automovie/motions";

import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundEntityLaw } from "../structures/IPlaygroundEntityLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

type Sailing = Extract<IPlaygroundEntityLaw, ISailLawName>;

/** Declare the stock dinghy's run from its own beam, length and mass. */
export function playgroundSail(
  law: Sailing,
  model: SceneArchetype.Model,
  placement: IAutoMovieRigidTransform,
  displayEnd: number,
): IAutoMovieResult<IAutoMovieMotionMovementEntity, IAutoMovieConstraintError, null> {
  const { beam, length } = model.dimensions;
  if (!SceneArchetype.physical(model) || beam === undefined || length === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      law.subject, "entityMotion.laws.subject", model.id,
      `${law.name} needs the stock sailing hull's beam and length.`,
      "Place a stock sailing hull that declares beam, length and mass.",
    );
  const mass: number = model.properties.mass;
  const run = { entity: AutoMovieCoreEntity.fromModel(model), placement, start: 0 };
  function hull(
    sailed: Extract<Sailing, ISailTurnName>["params"]["before"],
  ): IAutoMovieMotionCourseSail.IHull {
    return { ...sailed.hull, beam: beam!, length: length!, mass: mass + sailed.payload };
  }
  switch (law.name) {
    case "AutoMovieMotionSail.steady": {
      const { payload: _payload, ...sail } = law.params;
      return {
        success: true,
        value: AutoMovieMotionSail.steady({ ...run, ...sail, hull: hull(law.params), boom: "boom" }),
      };
    }
    case "AutoMovieMotionSail.plane": {
      const { payload, ...input } = law.params;
      return {
        success: true,
        value: AutoMovieMotionSail.plane({ ...run, ...input, beam, mass: mass + payload }),
      };
    }
    case "AutoMovieMotionSail.turn": {
      const { before, ...turn } = law.params;
      const { payload: _payload, ...sail } = before;
      return {
        success: true,
        value: AutoMovieMotionSail.turn({
          ...run, ...sail, hull: hull(before), boom: "boom", turn, end: displayEnd,
        }),
      };
    }
  }
}

export interface ISailLawName {
  name: "AutoMovieMotionSail.steady" | "AutoMovieMotionSail.turn" | "AutoMovieMotionSail.plane";
}

interface ISailTurnName {
  name: "AutoMovieMotionSail.turn";
}
