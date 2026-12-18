import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";
import { declareQuadrupedBody } from "./declareQuadrupedBody";

/**
 * A four-legged animal's body together with what it carries.
 *
 * No study gives these species' segment masses, so the parts divide the mass by
 * their volumes. No friction of their feet is known either.
 */
export function declareQuadrupedAnimal<Id extends string>(
  props: IDeclareQuadrupedAnimalProps<Id>,
): IAutoMovieModelDeclaration<
  Id | AutoMovieArchetypeQuadrupedBody.Bone,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { id, name, dimensions, fragments } = props;
  const { withersHeight, girth, mass } = dimensions.values;
  const carried: Partial<
    Record<AutoMovieArchetypeQuadrupedBody.Bone, readonly string[]>
  > = {};
  for (const fragment of fragments)
    for (const [bone, parts] of Object.entries(fragment.carried ?? {}) as [
      AutoMovieArchetypeQuadrupedBody.Bone,
      readonly string[],
    ][])
      carried[bone] = [...(carried[bone] ?? []), ...parts];
  const body = declareQuadrupedBody({
    body: props.body,
    foot: props.foot,
    withers: withersHeight!,
    girth: girth!,
    carried,
    ...(props.ears === undefined ? {} : { ears: props.ears }),
  });
  return {
    id,
    name,
    dimensions,
    ...(props.mass === undefined ? {} : { derived: { mass: props.mass } }),
    parts: [...body.parts, ...fragments.flatMap(({ parts }) => parts)],
    connections: [
      ...body.connections,
      ...fragments.flatMap(({ connections }) => connections ?? []),
    ],
    joints: body.joints,
    sites: fragments.flatMap(({ sites }) => sites ?? []),
    entity: body.entity,
    physics: { mass: (props.mass ?? mass)!, material: "skin" },
  };
}
