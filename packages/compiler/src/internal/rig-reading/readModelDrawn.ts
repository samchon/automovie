import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/**
 * Read how far each link of a model or supplied-model declaration is drawn
 * outside its solids, by the id of the link.
 */
export function readModelDrawn(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"model" | "supplied-model">,
  rig: IMadeRig,
): IAutoMovieStagingResult<Readonly<Record<string, number>>, Readonly<Record<string, number>>> {
  const { model } = request;
  const jointsProduct = model.product(key, { type: "joints" });
  const { value: joints } = jointsProduct;
  if (joints === null) {
    const { errors, warnings } = queryFindings([jointsProduct]);
    return rigAnswer(
      {},
      errors,
      errors.length > 0 || warnings.length > 0
        ? warnings
        : [
            {
              domain: "compiler",
              producer: "rigReading.drawn",
              kind: "missing",
              severity: "warning",
              path: "",
              segments: [],
              sources: [],
              iterations: [],
              value: key.id,
              expected: "Compiled joint hierarchy for drawn offset measurement",
              reason: `Declaration "${key.id}" produced no joint product, so no drawn offsets could be measured.`,
              fix: "Fix the declaration's model errors or supply a model with valid joints.",
            },
          ],
    );
  }
  const source = {
    joints,
    entity: model.product(key, { type: "entity" }).value,
    fixedParts: model.product(key, { type: "fixedParts" }).value ?? [],
    lines: model.product(key, { type: "lines" }).value ?? [],
  };
  const scene = model.product(key, { type: "scene" });
  const { errors, warnings } = queryFindings([scene]);
  if (scene.value === null) return rigAnswer({}, errors, warnings);
  return rigAnswer(
    AutoMovieKinematicsRigMaking.drawn({ source, rig, scene: scene.value }),
    errors,
    warnings,
  );
}
