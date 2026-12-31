import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { asPartUse } from "./asPartUse";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Mount a reusable mixer onto a basin or kitchen sink deck of stated dimensions.
 */
export function declareMixerDeckPart(
  compose: typeof AutoMovieArchetypeMixer.compose,
  params: AutoMovieArchetypeMixer.IDeckParams = {},
): IAutoMoviePartAssembly {
  const width = params.width ?? 0.6;
  const depth = params.depth ?? 0.48;
  const thickness = params.thickness ?? 0.04;
  const mixerInset = params.mixerInset ?? 0.06;
  const material: string = params.material ?? "ceramic";
  const mixerUse =
    params.mixer !== undefined
      ? asPartUse(params.mixer)
      : AutoMovieArchetypePart.use(compose());

  const halfThickness = scaled(0.5, thickness);
  const negHalfThickness = scaled(-0.5, thickness);
  const mixerZ = sum(scaled(-0.5, depth), mixerInset);

  const slab: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: thickness, depth },
      material,
      weight: { type: "density", kgPerM3: 2400 },
    },
    ports: {
      base: partPort([0, negHalfThickness, 0], "base"),
      mixerMount: partPort([0, halfThickness, mixerZ], "support"),
    },
    sites: {
      top: {
        ...AutoMovieArchetypeContact.of({ frame: partFrame([0, halfThickness, 0]), shape: { type: "pad", width, depth } }),
        material,
      },
    },
    drawing: params.slabDrawing ?? JOINERY_DRESSES.top,
  });

  return AutoMovieArchetypePart.assemble({
    base: "slab",
    uses: {
      slab: AutoMovieArchetypePart.use(slab),
      mixer: mixerUse,
    },
    joins: {
      mountMixer: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("slab", "mixerMount"),
        AutoMovieArchetypePart.ref("mixer", "mount"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("slab", "base"),
      mouth: AutoMovieArchetypePart.ref("mixer", "mouth"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("slab", "top"),
      mouth: AutoMovieArchetypePart.ref("mixer", "mouth"),
      grip: AutoMovieArchetypePart.ref("mixer", "grip"),
    },
    controls: {
      tap: AutoMovieArchetypePart.ref("mixer", "tap"),
      lift: AutoMovieArchetypePart.ref("mixer", "lift"),
      ...(params.hasStream ? { pouring: AutoMovieArchetypePart.ref("mixer", "pouring") } : {}),
    },
  });
}
