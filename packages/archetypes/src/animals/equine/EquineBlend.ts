import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { QuadrupedRestFloor } from "../quadruped/QuadrupedRestFloor";

/*
 * An equid's body between two posed models of it at their placements, read in
 * the second's placement and held on the floor by its lowest part.
 *
 * Each part's and contact's world frame blends from the first model's to the
 * second's, the rotation by spherical interpolation and the translation
 * linearly, at the share; the blend is then raised by the depth its lowest part
 * would reach under the floor, so the body rests on the floor rather than
 * passing through it. It is the transition between a stride or a stance and a
 * lying pose, where the two poses share no common rig path.
 * Parameter from: The first posed model.
 * Parameter fromPlacement: Its placement.
 * Parameter to: The second posed model, whose parts and contacts the blend keeps.
 * Parameter toPlacement: Its placement, the blend's own.
 * Parameter share: 0 for the first pose, 1 for the second.
 * Returns: The blended model in the second's placement.
 */
export function EquineBlend<Id extends string, D extends string>(
  from: AutoMovieArchetype<Id, D>,
  fromPlacement: IAutoMovieTransform,
  to: AutoMovieArchetype<Id, D>,
  toPlacement: IAutoMovieTransform,
  share: number,
): AutoMovieArchetype<Id, D> {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    toPlacement.rotation,
  );
  function local(frame: IAutoMovieTransform): IAutoMovieTransform {
    return {
      ...frame,
      rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
      translation: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          frame.translation,
          toPlacement.translation,
        ),
      ),
    };
  }
  function mix(
    a: IAutoMovieTransform,
    b: IAutoMovieTransform,
  ): IAutoMovieTransform {
    return local({
      ...b,
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        a.rotation,
        b.rotation,
      )(share),
      translation: AutoMovieEngineVector3.prepareLerp(
        a.translation,
        b.translation,
      )(share),
    });
  }
  // Both poses are of one animal, so a part or contact of one stands at the same place in the other.
  let parts: IAutoMovieModelPart[] = to.parts.map(
    (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
      const was: IAutoMovieModelPart | undefined = from.parts[index];
      if (
        was?.transform === undefined ||
        was.transform === null ||
        part.transform === null
      )
        return part;
      return {
        ...part,
        transform: mix(
          AutoMovieArchetypeFrame.compose(fromPlacement, was.transform),
          AutoMovieArchetypeFrame.compose(toPlacement, part.transform),
        ),
      };
    },
  );

  // Hold the blended body on the floor by its lowest part.
  const cells: AutoMovieArchetype["convexCells"] = to.convexCells;
  const lowest: number = Math.min(
    ...parts
      .filter((part: IAutoMovieModelPart): boolean => part.transform !== null)
      .map((part: IAutoMovieModelPart): number =>
        QuadrupedRestFloor(
          {
            ...part,
            transform: AutoMovieArchetypeFrame.compose(
              toPlacement,
              part.transform!,
            ),
          },
          cells,
        ),
      ),
  );
  const lift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    {
      x: 0,
      y: Math.max(0, -lowest),
      z: 0,
    },
  );
  parts = parts.map(
    (part: IAutoMovieModelPart): IAutoMovieModelPart =>
      part.transform === null
        ? part
        : {
            ...part,
            transform: {
              ...part.transform,
              translation: AutoMovieEngineVector3.add(
                part.transform.translation,
                lift,
              ),
            },
          },
  );
  return to.reposed(
    parts,
    to.affordances.map(
      (
        contact: IAutoMovieAffordance,
        index: number,
      ): IAutoMovieTransform => {
        const was: IAutoMovieTransform =
          from.affordances[index]?.frame ?? contact.frame;
        const frame: IAutoMovieTransform = mix(
          AutoMovieArchetypeFrame.compose(fromPlacement, was),
          AutoMovieArchetypeFrame.compose(toPlacement, contact.frame),
        );
        return {
          ...frame,
          translation: AutoMovieEngineVector3.add(frame.translation, lift),
        };
      },
    ),
  );
}
