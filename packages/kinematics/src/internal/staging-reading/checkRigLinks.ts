import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkDirection } from "./checkDirection";
import { checkHull } from "./checkHull";
import { checkMesh } from "./checkMesh";
import { checkNumber } from "./checkNumber";
import { checkRigMass } from "./checkRigMass";
import { checkRotation } from "./checkRotation";
import { refuseMaterial } from "./refuseMaterial";

/** Test the masses, the solids and the flow of all links. */
export function checkRigLinks(
  layout: IRigLayout,
  report: IReadingReport,
): void {
  const { rig, names, links, places } = layout;
  rig.links.forEach(({ mass, solids, drawn, flow }, link: number): void => {
    if (mass) checkRigMass(report, ["links", link, "mass"], mass);
    solids.forEach((solid, index: number): void =>
      checkSolid(solid, link, ["links", link, "solids", index]),
    );
    checkNumber(report, ["links", link, "drawn"], drawn, {
      least: 0,
      unit: "m",
    });
    checkNumber(report, ["links", link, "flow", "face"], flow?.face, {
      least: 0,
    });
    checkNumber(report, ["links", link, "flow", "round"], flow?.round, {
      least: 0,
    });
    flow?.sides?.forEach(({ out, face }, side: number): void => {
      checkDirection(report, ["links", link, "flow", "sides", side, "out"], out);
      checkNumber(
        report,
        ["links", link, "flow", "sides", side, "face"],
        face,
        { least: 0 },
      );
    });
  });

  function checkSolid(
    solid: IAutoMovieRigSolid,
    link: number,
    segments: ReadingPath,
  ): void {
    if (names.materials.has(solid.material) === false)
      refuseMaterial(layout, report, [...segments, "material"], solid.material);
    if (solid.kind !== "terrain")
      checkRotation(report, [...segments, "transform", "rotation"], solid.transform.rotation);
    if (
      solid.kind === "sphere" ||
      solid.kind === "capsule" ||
      solid.kind === "cylinder"
    )
      checkNumber(report, [...segments, "radius"], solid.radius, { above: 0, unit: "m" });
    if (solid.kind === "capsule")
      checkNumber(report, [...segments, "halfLength"], solid.halfLength, { least: 0, unit: "m" });
    if (solid.kind === "cylinder")
      checkNumber(report, [...segments, "halfLength"], solid.halfLength, { above: 0, unit: "m" });
    if (solid.kind === "box")
      for (const axis of ["x", "y", "z"] as const)
        checkNumber(report, [...segments, "halfExtents", axis], solid.halfExtents[axis], { above: 0, unit: "m" });
    if (solid.kind === "hull") checkHull(report, segments, solid.points);
    if (solid.kind === "mesh") checkMesh(report, segments, solid);
    if (solid.kind === "terrain" && layout.whole) checkGround(link, segments);
  }

  function checkGround(link: number, segments: ReadingPath): void {
    for (let at: number = places[link]!; at >= 0; at = links[at]!.parent) {
      if (links[at]!.count === 0) continue;
      addFinding(report, {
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
