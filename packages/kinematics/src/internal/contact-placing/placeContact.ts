import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { refuseWay } from "../path-laying/refuseWay";
import type { IContactSpan } from "./IContactSpan";
import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import { choosePlace } from "./choosePlace";
import { directionShapes } from "./directionShapes";
import { findContactSides } from "./findContactSides";
import { listDirections } from "./listDirections";
import { readTurns } from "./readTurns";
import { relateContact } from "./relateContact";
import { standAtStart } from "./standAtStart";
import { turnAbout } from "./turnAbout";
import { wantPlace } from "./wantPlace";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/** Choose the values of one relation for its whole time. */
export function placeContact(
  props: AutoMovieKinematicsContactPlacing.IProps, span: IContactSpan,
): IAutoMovieStagingResult<AutoMovieKinematicsContactPlacing.IPlace> {
  const { staging, schedule } = props;
  const { address, statement } = staging.statements[span.statement]!;
  const relation = statement as RelationStatement;
  const name: string = address.path.join("/");
  const segments: readonly (string | number)[] = ["statements", span.statement];
  const faces: boolean = relation.meet === "surfaces";
  const directions: readonly RelationDirection[] = listDirections(relation);
  const rested: readonly boolean[] = directions.map(({ type }) => type === "rested");
  const answer = (values: readonly number[], at: number, place: Pick<INearestPlace, "moved" | "by">): AutoMovieKinematicsContactPlacing.IPlace => ({
    statement: span.statement, values: Float64Array.from(values, (value, index) => (rested[index] ? value : Number.NaN)), at, moved: place.moved, by: place.by,
  });
  // @todo Compare the rest place at a moment that the author names. Contacts that follow
  // each other on one place need it.
  if (directions.some((direction) => direction.type === "rested" && direction.at !== undefined))
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: name,
      expected: "A direction that rests as in the middle of its interval",
      reason: `${name} names the moment at which its rest place is compared, and only the middle is read yet.`,
      fix: "Leave the moment out, or hold the direction at a value.",
    }, segments);
  const sides = findContactSides(staging, span.statement);
  if (!sides.success) return sides;
  const { first, tip, chain } = sides.value;
  const { rig, from } = staging.bodies[tip.body]!;
  const tolerance = { ...staging.staging.tolerance, ...relation.tolerance };

  if (span.from === schedule.seconds[from]) {
    const stood = standAtStart(props, sides.value, directions, faces, span.from, tolerance);
    if (!stood.success) return stood;
    if (stood.value) return { success: true, value: answer(stood.value, span.from, { moved: 0, by: null }) };
  }

  const near: number = Math.max(relation.begin?.clear ?? 0, relation.end?.clear ?? 0, tolerance.distance);
  const found = wantPlace(props, sides.value, span, near);
  if (!found.success) return found;
  const wanted = found.value;
  const middle: number = (span.from + span.to) / 2;
  const undecided = (): ReturnType<typeof refuseWay> => refuseWay(PRODUCER, {
    kind: "undecided",
    value: middle,
    expected: "An end that is not turned upside down against its ground",
    reason: `The end of ${name} is half a turn away from its ground at ${middle} s, so its turn about the stated axis has no single value.`,
    fix: "Hold the turn at a value.",
  }, segments);

  let resting: IAutoMovieRigidTransform = wanted.tip;
  let chosen: Pick<INearestPlace, "moved" | "by"> = { moved: 0, by: null };
  if (rested[0] || rested[2]) {
    const limits: readonly (readonly IPlaceShape[] | null)[] = [directionShapes(directions[0]!, 1, address), directionShapes(directions[2]!, 0, address)];
    const level: boolean = [3, 5].every((index) => {
      const direction: RelationDirection = directions[index]!;
      return direction.type === "held" && direction.value === 0;
    });
    // The axes of an end that leans are not those of its ground.
    if (limits.includes(null) || (first && (!level || limits.some((one) => one!.length > 0))))
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: name,
        expected: "Level directions that rest, are open or have fixed limits in the axes of the ground",
        reason: `${name} limits the place of its end by a value that changes or in the axes of an end that may lean.`,
        fix: "Name the ground as the first frame and state the limits as fixed values.",
      }, segments);
    const contact: IAutoMovieRigidTransform = relateContact(wanted.tip, faces, false);
    const turn: RelationDirection = directions[4]!;
    const sign: number = first && !faces ? -1 : 1;
    const yaw: number | null = turn.type === "held" && typeof turn.value === "number"
      ? AutoMovieGeometryMath.radians(sign * turn.value)
      : turnAbout(contact.rotation, { x: 0, y: 1, z: 0 });
    if (yaw === null) return undecided();
    const up: RelationDirection = directions[1]!;
    const height: number = up.type === "held" && typeof up.value === "number" ? sign * up.value : contact.position.y;
    const reach = AutoMovieKinematicsReach.bound({
      rig,
      from: { link: chain.from, transform: rig.rig.joints![rig.links[chain.links[0]!]!.joint]!.frame },
      to: { link: tip.link, transform: tip.transform },
      free: chain.coordinates,
      values: wanted.values,
    });
    if (!reach.success) return reach;
    const { x, z } = wanted.carrier.position;
    const away: number = Math.sqrt(x * x + z * z);
    const aside: IPlanePoint = away === 0 ? { x: 1, z: 0 } : { x: x / away, z: z / away };
    const place = choosePlace(
      staging, span.statement, sides.value, faces, { x: contact.position.x, z: contact.position.z }, yaw,
      wanted.spots.map((spot) => ({ ...spot, height: spot.height - height })), reach.value, limits.flatMap((one) => one!), aside,
    );
    if (!place.success) return place;
    chosen = place.value;
    // An end that is seen from itself shows its ground, so its own attitude has to be known.
    const [sine, cosine] = [AutoMovieGeometryMath.sin(yaw / 2), AutoMovieGeometryMath.cos(yaw / 2)];
    const flat: IAutoMovieQuaternion = { x: 0, y: sine, z: 0, w: cosine };
    resting = {
      position: { x: place.value.x, y: height, z: place.value.z },
      rotation: first ? (faces ? AutoMovieGeometryQuaternion.multiply(flat, { x: 1, y: 0, z: 0, w: 0 }) : flat) : wanted.tip.rotation,
    };
    if (place.warnings) return complete(place.warnings);
  }
  return complete();

  function complete(
    warnings?: Extract<IAutoMovieStagingResult<INearestPlace>, { readonly success: true }>["warnings"],
  ): IAutoMovieStagingResult<AutoMovieKinematicsContactPlacing.IPlace> {
    const { position, rotation } = relateContact(resting, faces, first);
    const turns: readonly number[] | null = readTurns(rotation, rested.slice(3));
    if (!turns) return undecided();
    const value = answer([position.x, position.y, position.z, ...turns], middle, chosen);
    return warnings ? { success: true, value, warnings } : { success: true, value };
  }
}
