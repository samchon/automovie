import {
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySurfaceLineOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import { checkHull } from "./checkHull";
import { checkMesh } from "./checkMesh";
import { checkRigContents } from "./checkRigContents";
import { checkRigMass } from "./checkRigMass";
import { refuseMaterial } from "./refuseMaterial";

/** Test the masses, the contents, the solids and the flow of all links. */
export function checkRigLinks(
  layout: Reading.IRigLayout,
  report: Reading.IReadingReport,
): void {
  const { rig, names, links, places } = layout;
  rig.links.forEach(({ mass, contents, solids, drawn, flow }, link: number): void => {
    if (mass) checkRigMass(report, ["links", link, "mass"], mass);
    contents?.forEach((room, index: number): void =>
      checkRigContents(layout, report, ["links", link, "contents", index], room),
    );
    solids.forEach((solid, index: number): void =>
      checkSolid(solid, link, ["links", link, "solids", index]),
    );
    Reading.checkNumber(report, ["links", link, "drawn"], drawn, {
      least: 0,
      unit: "m",
    });
    for (const part of ["drag", "lift", "settles"] as const)
      Reading.checkNumber(report, ["links", link, "flow", part], flow?.[part], {
        least: 0,
      });
  });

  function checkSolid(
    solid: IAutoMovieRigSolid,
    link: number,
    segments: Reading.ReadingPath,
  ): void {
    if (names.materials.has(solid.material) === false)
      refuseMaterial(layout, report, [...segments, "material"], solid.material);
    if (solid.kind !== "terrain")
      Reading.checkRotation(report, [...segments, "transform", "rotation"], solid.transform.rotation);
    if (
      solid.kind === "sphere" ||
      solid.kind === "capsule" ||
      solid.kind === "cylinder"
    )
      Reading.checkNumber(report, [...segments, "radius"], solid.radius, { above: 0, unit: "m" });
    if (solid.kind === "capsule")
      Reading.checkNumber(report, [...segments, "halfLength"], solid.halfLength, { least: 0, unit: "m" });
    if (solid.kind === "cylinder")
      Reading.checkNumber(report, [...segments, "halfLength"], solid.halfLength, { above: 0, unit: "m" });
    if (solid.kind === "box")
      for (const axis of ["x", "y", "z"] as const)
        Reading.checkNumber(report, [...segments, "halfExtents", axis], solid.halfExtents[axis], { above: 0, unit: "m" });
    const before: number = report.errors.length;
    if (solid.kind === "hull") checkHull(report, segments, solid.points);
    if (solid.kind === "mesh") checkMesh(report, segments, solid);
    if (solid.kind === "terrain" && layout.whole) checkGround(link, segments);
    if (report.errors.length === before) {
      if (solid.kind === "hull" || solid.kind === "mesh") {
        const line = AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(solid);
        if (!line.success)
          for (const error of line.errors)
            Reading.addFinding(report, {
              kind: "range",
              segments,
              value: solid.id,
              expected: error.expected ?? "A solid with a surface",
              reason: error.reason,
              fix: error.fix ?? "Give a valid surface solid.",
            });
      }
      if (
        report.errors.length === before &&
        (solid.kind === "terrain" || solid.kind === "mesh")
      ) {
        const gap = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid);
        if (!gap.success)
          for (const error of gap.errors)
            Reading.addFinding(report, {
              kind: "range",
              segments,
              value: solid.id,
              expected: error.expected ?? "A solid with a valid surface gap",
              reason: error.reason,
              fix: error.fix ?? "Give a valid surface solid.",
            });
      }
    }
  }

  function checkGround(link: number, segments: Reading.ReadingPath): void {
    for (let at: number = places[link]!; at >= 0; at = links[at]!.parent) {
      if (links[at]!.count === 0) continue;
      Reading.addFinding(report, {
        kind: "unsupported",
        segments,
        value: rig.links[link]!.id,
        expected: "A link that no joint can move",
        reason: `The joint "${rig.joints![links[at]!.joint]!.id}" moves the ground.`,
        fix: "Fix the ground to the root, or give the joint no axis.",
      });
      return;
    }
  }
}
