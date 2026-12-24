import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieStagingResult, IAutoMovieTolerance } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSides } from "./IContactSides";
import type { RelationDirection } from "./RelationDirection";
import { placeLinks } from "./placeLinks";
import { readTurns } from "./readTurns";
import { relateContact } from "./relateContact";

/**
 * The six numbers of a relation in the state in which the body begins, or `null` when its
 * frames do not meet there within the tolerance.
 *
 * A relation begins only where its frames meet. So a body that begins on its ground stays
 * where it stands, and the start of one that hangs above it or sinks into it says nothing
 * of the contact.
 */
export function standAtStart(
  props: AutoMovieKinematicsContactPlacing.IProps, { tip, ground, first }: IContactSides, directions: readonly RelationDirection[],
  faces: boolean, second: number, tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">,
): IAutoMovieStagingResult<readonly number[] | null> {
  if (props.staging.bodies[tip.body]!.start === null) return { success: true, value: null };
  const body = placeLinks({ ...props, pieces: [] }, tip.body, [tip.link], second);
  if (!body.success) return body;
  const under = placeLinks(props, ground.body, [ground.link], second);
  if (!under.success) return under;
  const place = (link: IAutoMovieRigidTransform, transform: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
    AutoMovieGeometryRigidTransform.prepareCompose(link)(transform);
  const { position, rotation } = relateContact(
    AutoMovieGeometryRigidTransform.prepareRelative(place(under.value.links[0]!, ground.transform))(place(body.value.links[0]!, tip.transform)),
    faces, first,
  );
  const turns: readonly number[] | null = readTurns(rotation, directions.slice(3).map(({ type }) => type === "rested"));
  if (!turns) return { success: true, value: null };
  const values: readonly number[] = [position.x, position.y, position.z, ...turns];
  const meets: boolean = directions.every((direction, index) => direction.type !== "held" || typeof direction.value !== "number"
    || Math.abs(values[index]! - direction.value) <= (index < 3 ? tolerance.distance : tolerance.angle));
  return { success: true, value: meets ? values : null };
}
