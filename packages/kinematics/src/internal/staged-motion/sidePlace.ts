import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { linkFrame } from "./linkFrame";

/**
 * World position of one resolved relation side on a staged sample, metres.
 *
 * A loose side evaluates as the weighted mean of its carrier points; an aimed side lies at the
 * origin frame it aims from; an offset or weighted-between side composes from its base frames.
 * Returns `null` when a referenced body is absent or the frame rule cannot be placed from link
 * and loose samples alone.
 */
export function sidePlace(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  side: IAutoMovieResolvedFrame,
): IAutoMovieVector3 | null {
  if (side.type === "derived") {
    const { rule, of } = side;
    if (rule.type === "aimed") return sidePlace(motion, sample, of[0]!);
    if (rule.type === "offset") {
      const [base] = of;
      if (base?.type !== "fixed") return null;
      const { by, shift } = rule;
      const inner: IAutoMovieRigidTransform = {
        position: AutoMovieGeometryVector3.add(by.position, {
          x: shift?.x ?? 0,
          y: shift?.y ?? 0,
          z: shift?.z ?? 0,
        }),
        rotation: by.rotation,
      };
      return sidePlace(motion, sample, {
        ...base,
        transform: AutoMovieGeometryRigidTransform.prepareCompose(base.transform)(
          inner,
        ),
      });
    }
    if (rule.type !== "between") return null;
    const total: number = rule.members.reduce(
      (sum, { weight }): number => sum + weight,
      0,
    );
    let mean: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
    for (const [i, { weight }] of rule.members.entries()) {
      const place: IAutoMovieVector3 | null = sidePlace(motion, sample, of[i]!);
      if (!place) return null;
      mean = AutoMovieGeometryVector3.addScaled(mean, place, weight / total);
    }
    return mean;
  }
  if (side.body === -1)
    return side.type === "fixed" ? side.transform.position : null;
  const body: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
  if (body.type === "absent") return null;
  if (side.type === "fixed")
    return AutoMovieGeometryRigidTransform.preparePoint(linkFrame(body, side.link))(side.transform.position);
  const { rig, sites } = motion.bodies[side.body]!.rig;
  const { id, loose } = sites[side.site]!;
  const named = rig.sites?.[side.site];
  const site: IAutoMovieRigSite | undefined = named?.id === id ? named : rig.sites?.find((one) => one.id === id);
  const points: Float32Array | undefined = body.loose[loose];
  if (!points || site?.on.type !== "loose") return null;
  let mean: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  for (const { index, weight } of site.on.points)
    mean = AutoMovieGeometryVector3.addScaled(
      mean,
      {
        x: points[3 * index]!,
        y: points[3 * index + 1]!,
        z: points[3 * index + 2]!,
      },
      weight,
    );
  return mean;
}
