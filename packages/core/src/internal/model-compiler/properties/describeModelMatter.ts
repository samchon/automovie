import type {
  AutoMovieAcousticMaterial,
  IAutoMovieModelFriction,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelMatter } from "../IModelMatter";
import { attemptModel } from "../attemptModel";
import { MODEL_ACOUSTIC } from "./MODEL_ACOUSTIC";
import { MODEL_FRICTION } from "./MODEL_FRICTION";
import { readModelFriction } from "./readModelFriction";

/** A bound of a measured value. */
interface IBound {
  readonly test: (value: number) => boolean;
  readonly text: string;
}

const RATIO: IBound = {
  test: (value: number): boolean => value >= 0 && value <= 1,
  text: "between 0 and 1",
};
const POSITIVE: IBound = {
  test: (value: number): boolean => value > 0 && value < Infinity,
  text: "positive and finite",
};

/**
 * The documented bounds of `IAutoMovieBodyContact`. A gyration of 2/3 is a thin
 * hollow shell, the largest a round body has.
 */
const CONTACT_BOUNDS: Readonly<
  Record<keyof NonNullable<IAutoMovieModelPhysics["outcome"]>, IBound>
> = {
  embed: {
    test: (value: number): boolean => value >= 0 && value < Infinity,
    text: "finite and at least 0",
  },
  rolling: RATIO,
  gyration: {
    test: (value: number): boolean => value > 0 && value <= 2 / 3,
    text: "above 0 and at most 2/3",
  },
  passLoss: RATIO,
  fracture: POSITIVE,
  glance: {
    test: (value: number): boolean => value >= 0 && value <= 90,
    text: "between 0 and 90 degrees",
  },
};

/**
 * What a model is made of, its friction on the ground and its measured contact
 * data.
 *
 * Friction is read from the published pairs of `MODEL_FRICTION`; an unmeasured
 * pair is a finding, never an estimate. So is every value outside its
 * documented range.
 */
export function describeModelMatter(context: IModelContext): IModelMatter {
  const { physics } = context.declaration;
  if (physics === null)
    return {
      material: null,
      friction: null,
      kineticFriction: null,
      restitution: null,
      drag: null,
      contact: null,
    };
  const { material, rests, restitution, drag, outcome } = physics;
  check(context, "restitution", restitution, RATIO);
  check(context, "drag.coefficient", drag?.coefficient, POSITIVE);
  check(context, "drag.area", drag?.area, POSITIVE);
  for (const [name, bound] of Object.entries(CONTACT_BOUNDS))
    check(
      context,
      `outcome.${name}`,
      outcome?.[name as keyof typeof CONTACT_BOUNDS],
      bound,
    );
  if (
    outcome?.fracture !== undefined &&
    (context.declaration.fragments ?? []).length === 0
  )
    attemptModel(
      context,
      "parameter",
      "outcome.fracture",
      outcome.fracture,
      (): void => {
        throw new Error("the model declares no fragments to break into");
      },
    );

  let pair: IAutoMovieModelFriction | null = null;
  if (rests !== undefined)
    attemptModel(context, "parameter", "rests", rests, (): void => {
      pair = findFriction(rests, physics.ground ?? "concrete");
    });
  const acoustic: AutoMovieAcousticMaterial | null =
    physics.acoustic ?? MODEL_ACOUSTIC[material];
  return {
    material,
    ...(acoustic === null ? {} : { acoustic }),
    ...readCoefficients(pair),
    restitution: restitution ?? null,
    drag: drag === undefined ? null : { ...drag },
    contact: outcome === undefined ? null : { ...outcome },
  };
}

function check(
  context: IModelContext,
  axis: string,
  value: number | undefined,
  bound: IBound,
): void {
  if (value !== undefined)
    attemptModel(context, "parameter", axis, value, (): void => {
      if (!bound.test(value))
        throw new Error(`${value} is not ${bound.text}`);
    });
}

function findFriction(
  rests: NonNullable<IAutoMovieModelPhysics["rests"]>,
  ground: NonNullable<IAutoMovieModelPhysics["ground"]>,
): IAutoMovieModelFriction {
  const pair: IAutoMovieModelFriction | null = readModelFriction(rests, ground);
  if (pair === null)
    throw new Error(
      `no measured friction is known for ${rests} on ${ground}; the measured pairs are ${Object.keys(MODEL_FRICTION).join(", ")}`,
    );
  return pair;
}

/** A measured range is read at its midpoint. */
function readCoefficients(
  pair: IAutoMovieModelFriction | null,
): Pick<IModelMatter, "friction" | "kineticFriction"> {
  function read(value: IAutoMovieModelFriction["kinetic"]): number | null {
    return value === null || typeof value === "number"
      ? value
      : (value[0] + value[1]) / 2;
  }
  return {
    friction: pair === null ? null : read(pair.static),
    kineticFriction: pair === null ? null : read(pair.kinetic),
  };
}
