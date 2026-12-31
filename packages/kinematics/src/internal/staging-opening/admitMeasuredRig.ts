import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRig } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { digestRig } from "../staging-reading/digestRig";
import { withoutFollowers } from "../staging-reading/withoutFollowers";

/** Bind drawing measurements to admitted link numbers, including omitted followers. */
export function admitMeasuredRig(
  admit: IPasses["admitRig"],
  unit: string,
  rig: IAutoMovieRig,
  keep: readonly string[],
): ReturnType<IPasses["admitRig"]> {
  if (!rig.links.some(({ drawn }) => drawn !== undefined)) return admit(unit, { rig, keep });
  const report = AutoMovieGeometryRigReadingOperations.openReport("AutoMovieKinematicsRigAdmission.admit");
  const distances = new Map<string, number>();
  const links = rig.links.map((link, index) => {
    if (link.drawn === undefined) return link;
    const { drawn, ...physical } = link;
    AutoMovieGeometryRigReadingOperations.checkNumber(report, ["links", index, "drawn"], drawn, { least: 0, unit: "m" });
    distances.set(link.id, drawn);
    return physical;
  });
  // Faults can change the link list or the place of another finding. Leave
  // correction and its ordering to the full admission in that case.
  if (report.errors.length) return admit(unit, { rig, keep });
  const physical = admit(unit, { rig: { ...rig, links }, keep });
  if (!physical.success || physical.warnings?.length) return admit(unit, { rig, keep });
  const prepared: IAutoMovieResolvedRig = physical.value;
  const { whole } = prepared;
  const measured = (source: IAutoMovieRig): IAutoMovieRig => ({
    ...source,
    links: source.links.map((link) => {
      const drawn = distances.get(link.id);
      return drawn === undefined ? link : { ...link, drawn };
    }),
  });
  const structure: string = whole?.digest ?? prepared.digest;
  const { digest } = digestRig(rig, structure);
  return {
    success: true,
    value: {
      ...prepared,
      rig: measured(prepared.rig),
      structure,
      digest: whole === undefined ? digest : withoutFollowers(
        digest, whole.links.slice(whole.first.link).map(({ id }) => id),
      ),
      ...(whole && { whole: { ...whole, digest, rig: measured(whole.rig) } }),
    },
  };
}
