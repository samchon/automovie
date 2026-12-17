import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { ArchetypeLocalShape } from "../path-clearance/ArchetypeLocalShape";
import type { IArchetypeRoundHull } from "../path-clearance/IArchetypeRoundHull";
import { readArchetypeLocalShape } from "../path-clearance/readArchetypeLocalShape";
import type { IAssemblyContactKernel } from "./IAssemblyContactKernel";
import type { IAssemblyContactPart } from "./IAssemblyContactPart";

/** Bind local dimensions once. Only the parent pose changes between reads. */
export function prepareAssemblyContactKernel(
  part: IAssemblyContactPart,
  rims: Map<string, IArchetypeRoundHull>,
): IAssemblyContactKernel | undefined {
  const local: ArchetypeLocalShape | undefined = readArchetypeLocalShape(
    part,
    part.cell,
    rims,
  );
  if (
    local === undefined ||
    (local.kind === "hull" &&
    !local.hull?.faces.length)
  )
    return undefined;
  const shape: IAutoMoviePhysicalShape = {
    ...local,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  return {
    geometry: part.geometry,
    contact: AutoMovieCorePhysics.prepareShapeContact(shape),
    feature: AutoMovieCorePhysics.preparePhysicalShapeContactFeature(shape, 0),
  };
}
