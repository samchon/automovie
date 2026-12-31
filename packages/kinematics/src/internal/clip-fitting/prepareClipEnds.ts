import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IClipEnd } from "./IClipEnd";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import { STILL_RATES } from "./STILL_RATES";
import { clipChainRatio } from "./clipChainRatio";
import { clipFinding } from "./clipFinding";
import { findClipLink } from "./findClipLink";
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";
import { joinRates } from "./joinRates";
import { listRigChain } from "./listRigChain";
import { measureRigChain } from "./measureRigChain";
import { measureSourceChain } from "./measureSourceChain";
import { placeClipSpot } from "./placeClipSpot";

/**
 * Prepare to read the ways of the ends that keep their place and not their angles.
 *
 * The recorded end is seen from the first joint of its chain in the axes of its carrier,
 * scaled by the lengths of both chains, and laid at the first joint of the rig's chain. An
 * end whose chain has no length on one side is told and gets no way. For a site on loose
 * matter the way is that of its place at rest in the link that carries the matter, which then
 * goes along by its own simulation.
 *
 * @param rested The links of the rig in the compared pose.
 * @param findings Gets what is left out.
 */
export function prepareClipEnds(
  { rig, body, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  rested: Float64Array,
  findings: StagedFinding[],
): readonly IClipEnd[] {
  if (!map.ends.length) return [];
  const endOf = findRigEnd(rig);
  const linkOf = findClipLink(links);
  return map.ends.flatMap(({ end, carrier, tip }): readonly IClipEnd[] => {
    const number: number = endOf(end);
    const { from, site } = rig.ends[number]!;
    const { link, transform } = fixRigSite(rig, site);
    const base: number = linkOf(carrier);
    const spot: IClipSpot = { link: linkOf(tip.link), at: tip.at };
    const { length, first } = measureSourceChain(links, compared, base, spot);
    const ratio = clipChainRatio(measureRigChain(rig, rested, number), length);
    if (typeof ratio === "string") {
      findings.push(
        clipFinding("error", {
          kind: "range",
          segments: ["map", "ends"],
          value: end,
          expected: "Two chains with a length above 0",
          reason: `The chain of ${end} ${ratio}, so the end gets no way of its own.`,
          fix: "Name the carrier at which the chain begins, and a tip away from it.",
        }),
      );
      return [];
    }
    const frame: IAutoMovieRigidTransform = {
      position: vectorAt(rested, 7 * from),
      rotation: quaternionAt(rested, 7 * from + 3),
    };
    const begin: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(frame)(
      vectorAt(rested, 7 * (listRigChain(rig, number)[0] ?? from)),
    );
    const axes: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.inverse(frame.rotation),
      AutoMovieGeometryQuaternion.multiply(map.place.turn, quaternionAt(compared.turns, 4 * base)),
    );
    return [{
      end,
      from: rig.links[from]!.id,
      frame: rig.sites[site]!.loose < 0
        ? { type: "body", body, frame: rig.sites[site]!.id }
        : {
            type: "offset",
            from: { type: "body", body, frame: rig.links[link]!.id },
            by: transform,
          },
      place: (sample) => {
        const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          placeClipSpot(sample, spot).position,
          vectorAt(sample.places, 3 * first),
        );
        const { x, y, z } = AutoMovieGeometryVector3.addScaled(
          begin,
          AutoMovieGeometryQuaternion.rotateVector(
            AutoMovieGeometryQuaternion.multiply(axes, AutoMovieGeometryQuaternion.inverse(quaternionAt(sample.turns, 4 * base))),
            arm,
          ),
          ratio,
        );
        return Float64Array.of(x, y, z);
      },
      rate: (source) => {
        const { place } = joinRates(source.link(spot.link, base), {
          place: Float64Array.of(AutoMovieGeometryVector3.length(spot.at.position), 0, 0, 0, 0),
          turn: STILL_RATES.turn,
        });
        const beside: Float64Array = source.link(first, base).place;
        return place.map((value, order) => Math.abs(ratio) * (value + beside[order]!));
      },
    }];
  });
}
