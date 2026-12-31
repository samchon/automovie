import {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySurfaceLineOperations,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { checkHull } from "./checkHull";
import { checkMesh } from "./checkMesh";
import { checkRigContents } from "./checkRigContents";
import { checkRigForms } from "./checkRigForms";
import { checkRigMass } from "./checkRigMass";
import { refuseMaterial } from "./refuseMaterial";

/** Test the masses, the contents, the solids and the flow of all links. */
export function checkRigLinks(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): void {
  const { rig, names, links, places } = layout;
  rig.links.forEach((
    { mass, contents, solids, drawn, flow, forms },
    link: number,
  ): void => {
    if (mass) checkRigMass(report, ["links", link, "mass"], mass);
    contents?.forEach((room, index: number): void =>
      checkRigContents(layout, report, ["links", link, "contents", index], room),
    );
    if (forms?.length)
      checkRigForms(layout, report, ["links", link, "forms"], forms);
    solids.forEach((solid, index: number): void =>
      checkSolid(solid, link, ["links", link, "solids", index]),
    );
    AutoMovieGeometryRigReadingOperations.checkNumber(report, ["links", link, "drawn"], drawn, {
      least: 0,
      unit: "m",
    });
    for (const part of ["drag", "lift", "settles"] as const)
      AutoMovieGeometryRigReadingOperations.checkNumber(report, ["links", link, "flow", part], flow?.[part], {
        least: 0,
      });
  });

  function checkSolid(
    solid: IAutoMovieRigSolid,
    link: number,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    if (names.materials.has(solid.material) === false)
      refuseMaterial(layout, report, [...segments, "material"], solid.material);
    if (solid.kind !== "terrain")
      AutoMovieGeometryRigReadingOperations.checkRotation(report, [...segments, "transform", "rotation"], solid.transform.rotation);
    if (
      solid.kind === "sphere" ||
      solid.kind === "capsule" ||
      solid.kind === "cylinder"
    )
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "radius"], solid.radius, { above: 0, unit: "m" });
    if (solid.kind === "capsule")
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "halfLength"], solid.halfLength, { least: 0, unit: "m" });
    if (solid.kind === "cylinder")
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "halfLength"], solid.halfLength, { above: 0, unit: "m" });
    if (solid.kind === "box")
      for (const axis of ["x", "y", "z"] as const)
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "halfExtents", axis], solid.halfExtents[axis], { above: 0, unit: "m" });
    const before: number = report.errors.length;
    if (solid.kind === "hull") checkHull(report, segments, solid.points);
    if (solid.kind === "mesh") checkMesh(report, segments, solid);
    if (solid.kind === "terrain" && layout.whole) checkGround(link, segments);
    if (report.errors.length > before) return;
    // Both only ask what is wrong. Whoever reads gaps or lines later builds the search tree for it. The
    // triangles of a mesh are the same for both.
    const errors: readonly IAutoMovieGeometryError[] = solid.kind === "terrain"
      ? AutoMovieGeometrySurfaceGapOperations.checkSurfaceGap(solid)
      : solid.kind === "hull" || solid.kind === "mesh"
        ? AutoMovieGeometrySurfaceLineOperations.checkSurfaceLine(solid)
        : [];
    for (const error of errors)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range",
        segments,
        value: solid.id,
        expected: error.expected ?? "A solid with a surface",
        reason: error.reason,
        fix: error.fix ?? "Give a valid surface solid.",
      });
  }

  function checkGround(link: number, segments: AutoMovieGeometryRigReadingOperations.ReadingPath): void {
    for (let at: number = places[link]!; at >= 0; at = links[at]!.parent) {
      if (links[at]!.count === 0) continue;
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
