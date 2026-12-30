import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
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
      : A.use(compose());

  const halfThickness = scaled(0.5, thickness);
  const negHalfThickness = scaled(-0.5, thickness);
  const mixerZ = sum(scaled(-0.5, depth), mixerInset);

  const slab: IAutoMoviePartLeaf = A.leaf({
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
        ...Contact.of({ frame: partFrame([0, halfThickness, 0]), shape: { type: "pad", width, depth } }),
        material,
      },
    },
    drawing: params.slabDrawing ?? JOINERY_DRESSES.top,
  });

  return A.assemble({
    base: "slab",
    uses: {
      slab: A.use(slab),
      mixer: mixerUse,
    },
    joins: {
      mountMixer: A.fixed(
        A.ref("slab", "mixerMount"),
        A.ref("mixer", "mount"),
      ),
    },
    ports: {
      base: A.ref("slab", "base"),
      mouth: A.ref("mixer", "mouth"),
    },
    sites: {
      top: A.ref("slab", "top"),
      mouth: A.ref("mixer", "mouth"),
      grip: A.ref("mixer", "grip"),
    },
    controls: {
      tap: A.ref("mixer", "tap"),
      lift: A.ref("mixer", "lift"),
      ...(params.hasStream ? { pouring: A.ref("mixer", "pouring") } : {}),
    },
  });
}
