import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRoutePlan,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IRouteStand } from "./IRouteStand";

/**
 * Find the nearest place at which a body can stand, among the places that lie whole
 * spacings from the asked one to both sides.
 *
 * They are read ring by ring round the asked place, only where a contact can meet a
 * ground, until no farther ring can hold a nearer one. The order is fixed, so one
 * question has one answer.
 *
 * @param props.asked Where the body is asked to stand and cannot.
 * @param props.most Greatest number of places that are read.
 * @param props.stand Reads a place, or gives null where the body cannot stand.
 * @returns The place and its distance from the asked one with the rise between them,
 *   metres, or null where none was found.
 */
export function nearestRouteStand(props: {
  readonly scene: readonly IAutoMovieEnvironmentCollisionShape[];
  readonly contacts: IAutoMovieRoutePlan.IBody["contacts"];
  readonly asked: IRouteStand;
  readonly spacing: number;
  readonly most: number;
  readonly stand: (x: number, z: number) => IRouteStand | null;
}): { readonly stand: IRouteStand; readonly distance: number } | null {
  const { scene, contacts, asked, spacing, most, stand } = props;
  const { x, z } = asked.pose;
  let [west, east, north, south]: number[] = [
    Infinity,
    -Infinity,
    Infinity,
    -Infinity,
  ];
  for (const { geometry } of scene)
    if (geometry.kind === "ground")
      for (const point of geometry.boundary) {
        west = Math.min(west!, point.x);
        east = Math.max(east!, point.x);
        north = Math.min(north!, point.z);
        south = Math.max(south!, point.z);
      }
  // The origin lies no farther from the ground than its contacts do from it.
  const arm: number = Math.max(
    ...contacts.map((contact) => hypotBinary64(contact.x, contact.z)),
  );
  const [left, right]: [number, number] = [
    Math.ceil((west! - arm - x) / spacing),
    Math.floor((east! + arm - x) / spacing),
  ];
  const [back, front]: [number, number] = [
    Math.ceil((north! - arm - z) / spacing),
    Math.floor((south! + arm - z) / spacing),
  ];
  if (left > right || back > front) return null;

  let best: { readonly stand: IRouteStand; readonly distance: number } | null = null;
  let count: number = 0;
  const last: number = Math.max(-left, right, -back, front);
  for (
    let ring: number = Math.max(1, left, -right, back, -front);
    ring <= last;
    ++ring
  ) {
    if (best !== null && best.distance <= ring * spacing) break;
    for (let k: number = Math.max(
      back,
      -ring,
    ); k <= Math.min(front, ring); ++k) {
      const side: boolean = Math.abs(k) === ring;
      for (
        let i: number = side ? Math.max(left, -ring) : -ring;
        i <= Math.min(right, ring);
        i += side ? 1 : 2 * ring
      ) {
        if (
          i < left ||
          best !== null && hypotBinary64(i, k) * spacing >= best.distance
        )
          continue;
        if (count++ === most) return best;
        const found: IRouteStand | null = stand(
          x + i * spacing,
          z + k * spacing,
        );
        if (found === null) continue;
        const distance: number = hypotBinary64(
          found.pose.x - x,
          found.y - asked.y,
          found.pose.z - z,
        );
        if (best === null || distance < best.distance)
          best = { stand: found, distance };
      }
    }
  }
  return best;
}
