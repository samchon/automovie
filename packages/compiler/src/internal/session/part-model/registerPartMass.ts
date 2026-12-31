import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { openPartQuery } from "./openPartQuery";

type Compiled = IAutoMovieGeometryPartCompiled;
type Demand = "body" | "model";

/** Keep the mass calculation independent of the surfaces on the current assembly. */
export function registerPartMass(
  registry: IAutoMovieCompilerRegistry,
): (context: IAutoMovieCompilerQueryContext, compiled: Compiled, demand: Demand) => Compiled {
  const finish = openPartQuery<IInput, IMass, never, never>(registry, () => ({
    name: "partModel.finishMass",
    frozen: true,
    settled: true,
    key: ({ compiled, demand }) => {
      const { deferredMass, linkFrames, model } = compiled;
      const { dimensions, provenance, restitution, drag, contact } = model;
      return {
        demand, deferredMass, linkFrames, dimensions, provenance, restitution, drag, contact,
        ...(demand === "model" && { forms: compiled.forms }),
      };
    },
    execute(_context, { input: { compiled, demand } }) {
      const finished = AutoMovieGeometryModel.finishPartMass(compiled, demand);
      const { model, scene, masses, moments, linkProperties, forms } = finished;
      return {
        success: true,
        value: {
          body: scene.body,
          model: {
            dimensions: model.dimensions,
            provenance: model.provenance,
            ...(demand === "model" && { properties: model.properties, masses: model.masses }),
          },
          ...(demand === "model" && {
            tables: { masses, moments, linkProperties, ...(forms !== undefined && { forms }) },
          }),
        },
      };
    },
  }));
  return (context, compiled, demand) => {
    if (!compiled.deferredMass ||
        (demand === "body" ? compiled.scene.body !== null : compiled.model.properties !== null))
      return compiled;
    const mass = finish(context, { input: { compiled, demand } }).value;
    return {
      ...compiled,
      ...mass.tables,
      model: { ...compiled.model, ...mass.model },
      scene: { ...compiled.scene, body: mass.body },
    };
  };
}

interface IInput {
  readonly compiled: Compiled;
  readonly demand: Demand;
}

interface IMass {
  readonly body: Compiled["scene"]["body"];
  readonly model: Pick<Compiled["model"], "dimensions" | "provenance"> &
    Partial<Pick<Compiled["model"], "properties" | "masses">>;
  readonly tables?: Pick<Compiled, "masses" | "moments" | "linkProperties" | "forms">;
}
