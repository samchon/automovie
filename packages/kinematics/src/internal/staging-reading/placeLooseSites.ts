import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { linkFrame } from "../least-work/linkFrame";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import { findHoldingLink } from "./findHoldingLink";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Place every site on loose matter against the link that carries this matter, while every
 * coordinate and the matter are at rest.
 *
 * A held point lies where its link holds it. The others keep the rest shape, shifted by the mean
 * way between the held points of that shape and the places where they are held.
 *
 * @param rig The rig without a fault, whose sites do not have these places yet.
 */
export function placeLooseSites(
  rig: IAutoMovieResolvedRig,
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
): readonly IAutoMovieResolvedSite[] {
  if (rig.sites.every(({ loose }): boolean => loose < 0)) return rig.sites;
  const { frames } = sweepFrames(
    rig,
    {
      body: 0,
      root: STILL,
      values: Float64Array.from(rig.coordinates, ({ rest }): number => rest),
      velocity: null,
      rates: null,
    },
    null,
    false,
  );
  const readers: Map<number, (point: number) => IAutoMovieVector3> = new Map<number, (
    point: number,
  ) => IAutoMovieVector3>();
  return rig.sites.map((site, index: number): IAutoMovieResolvedSite => {
    const { on } = rig.rig.sites![index]!;
    const link: number = on.type === "loose"
      ? (findHoldingLink(layout, on.id) ?? -1)
      : -1;
    if (on.type !== "loose" || link < 0) return site;
    const place: (point: number) => IAutoMovieVector3 = readers.get(site.loose) ?? readRest(site.loose);
    readers.set(site.loose, place);
    const position: IAutoMovieVector3 = on.points.reduce(
      (sum: IAutoMovieVector3, { index: point, weight }): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.addScaled(sum, place(point), weight),
      STILL.position,
    );
    return {
      ...site,
      carried: {
        link,
        transform: AutoMovieGeometryRigidTransform.prepareRelative(linkFrame(frames, link))({
          position,
          rotation: on.rotation ?? STILL.rotation,
        }),
      },
    };
  });

  /** Read where a point of a loose part lies, in the frame of the root. */
  function readRest(loose: number): (point: number) => IAutoMovieVector3 {
    const part = rig.rig.loose![loose]!;
    if (part.type === "joints") return (): IAutoMovieVector3 => STILL.position;
    const at = (numbers: Float64Array, point: number): IAutoMovieVector3 => ({
      x: numbers[3 * point]!,
      y: numbers[3 * point + 1]!,
      z: numbers[3 * point + 2]!,
    });
    const held: Map<number, IAutoMovieVector3> = new Map<number, IAutoMovieVector3>();
    let shift: IAutoMovieVector3 = STILL.position;
    for (const { link, points, at: places } of part.fixed) {
      const linkIndex: number = layout.places[layout.names.frames.get(link)!.index]!;
      const stand: (local: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(
        linkFrame(frames, linkIndex),
      );
      points.forEach((point: number, number: number): void => {
        const rest: IAutoMovieVector3 = at(part.rest, point);
        const own: IAutoMovieVector3 = places === undefined
          ? rest
          : stand(at(places, number));
        held.set(point, own);
        shift = AutoMovieGeometryVector3.add(shift, AutoMovieGeometryVector3.subtract(own, rest));
      });
    }
    return (point: number): IAutoMovieVector3 => held.get(point) ??
      AutoMovieGeometryVector3.addScaled(at(part.rest, point), shift, 1 / held.size);
  }
}
