import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMeshReduction,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentRing,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieRig,
} from "@automovie/interface";

import { dressingFinding } from "../dressing/dressingFinding";
import { withDressingWarnings } from "../dressing/withDressingWarnings";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import type { PART_WEARER_PRODUCTS } from "./PART_WEARER_PRODUCTS";

type Product = (typeof PART_WEARER_PRODUCTS)[number];
type Demand = Extract<IAutoMovieCompilerModel.IProduct[1], { type: Product }>;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Carrier = NonNullable<ReturnType<typeof AutoMovieGeometryGarment.preparePartWearer>["value"]>;

interface IBinding {
  readonly layout: Pick<IAutoMovieGeometryPartCompiled, "features" | "links" | "rootLink">;
  readonly scene: IAutoMovieModel;
  readonly rig: IAutoMovieRig;
  readonly surface?: string;
}

/** Share rest geometry across pose and reduction requests. A ring measurement needs neither. */
export function partWearerQueries(
  registry: IAutoMovieCompilerRegistry,
  open: () => IPartModelQueries,
) {
  const prepare = registry.register<IBinding, Carrier, IAutoMovieModelReader.Finding>({
    name: "partModel.wearer",
    execute: (_context, { input: { layout, scene, rig, surface } }) =>
      AutoMovieGeometryGarment.preparePartWearer(layout, scene, rig, surface),
  });
  const measure = registry.register<
    { name: string; ring: IAutoMovieGarmentRing },
    IAutoMovieModelProducts["section"],
    IAutoMovieModelReader.Finding
  >({
    name: "partModel.section",
    execute: (_context, { input: { name, ring } }) => {
      const center = AutoMovieGeometryGarment.ringCenter(ring);
      const result = AutoMovieGeometryGarment.ringSection(ring, center);
      return result.success ? { success: true, value: result.value } : {
        success: false, value: null,
        errors: result.errors.map(({ reason, expected }) => dressingFinding(
          "partModel.section", "closure", ["root", "part", "wearerRings", name], expected, reason,
        )),
      };
    },
  });
  const reduce = registry.register<
    { mesh: Carrier["mesh"]; deviation: number },
    Pick<IAutoMovieModelProducts.IWearerSkin, "vertices" | "indices">,
    IAutoMovieModelReader.Finding
  >({
    name: "partModel.wearerContact",
    execute: (context, { input: { mesh, deviation } }) => {
      const shared = AutoMovieGeometryGarment.garmentWearerRows(mesh);
      const work = shared && context.work?.();
      const bytes = mesh.indices!.length * Uint32Array.BYTES_PER_ELEMENT;
      work?.debit("operations", mesh.indices!.length);
      work?.debit("traversed", bytes);
      const release = work?.reserve(bytes);
      try {
        const indices = shared ? Uint32Array.from(mesh.indices!, (i) => shared[i]!) : mesh.indices!;
        return { success: true, value: AutoMovieGeometryMeshReduction.reduce(mesh.positions, indices, deviation) };
      } finally {
        release?.();
      }
    },
  });
  return (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    demand: Demand,
  ): IAutoMovieResult<IAutoMovieModelProducts[Product], Finding, null> => {
    const queries = open();
    const root = queries.boundRoot(context, key);
    const assembly = root?.part.type === "assembly" ? root.part : undefined;
    const values = root?.values ?? {};
    const units = root?.draw?.units ?? assembly?.draw?.units ?? {};
    if (demand.type === "section") {
      const rings = AutoMovieGeometryGarment.readPartRings(
        assembly?.wearerRings, values, units, undefined, demand.name,
      );
      if (!rings.success) return rings;
      return measure(context, { input: { name: demand.name, ring: rings.value[demand.name]! } });
    }
    const compiled = queries.compile(context, key, "omit");
    if (!compiled.success) return { ...compiled, value: null };
    const { features, links, rootLink } = compiled.value;
    const drawing = queries.drawing(context, key);
    if (!drawing.success) return { ...drawing, value: null };
    const made = queries.rig(context, compiled.value, []);
    const warnings: Finding[] = [...drawing.warnings ?? []];
    for (const warning of made.warnings ?? [])
      warnings.push({ ...dressingFinding("partModel.wearer", "unsupported", warning.segments,
        warning.expected, warning.reason), severity: "warning", fix: warning.fix });
    if (!made.success) return {
      success: false, value: null, warnings,
      errors: made.errors.map((error) => ({
        ...dressingFinding("partModel.wearer", "unsupported", error.segments, error.expected, error.reason),
        fix: error.fix,
      })),
    };
    const carrier = prepare(context, { input: {
      layout: { features, links, rootLink }, scene: drawing.value.scene, rig: made.value,
      ...(assembly?.wearerSurface !== undefined && { surface: assembly.wearerSurface }),
    } });
    if (!carrier.success) return withDressingWarnings(warnings, carrier);
    const { mesh, rest, frames } = carrier.value;
    if (demand.type === "wearerSkin") {
      const admitted = AutoMovieGeometryGarment.readWearerDeviation("partModel.wearerSkin", demand.deviation);
      warnings.push(...admitted.warnings);
      const deviation = admitted.value;
      const reduced = reduce(context, { input: { mesh, deviation } });
      if (!reduced.success) return withDressingWarnings(warnings, reduced);
      return {
        success: true,
        value: { mesh, rest, frames, deviation, ...reduced.value },
        ...(warnings.length && { warnings }),
      };
    }
    const rings = AutoMovieGeometryGarment.readPartRings(
      assembly?.wearerRings, values, units, mesh.indices!.length / 3,
    );
    if (!rings.success) return withDressingWarnings(warnings, rings);
    const posed = AutoMovieGeometryGarment.posePartWearer(carrier.value, rings.value, demand);
    if (!posed.success || !posed.value.drawing) return withDressingWarnings(warnings, posed);
    // Painting cannot change the rest carrier or invalidate its reduction.
    const appearance = queries.appearance(context, key);
    if (!appearance.success) return { ...appearance, value: null, warnings };
    const painted = new Map(appearance.value.parts.map((part) => [part.id, part]));
    const { model, skin } = posed.value.drawing;
    const parts = model.parts.map((part) => {
      const look = painted.get(part.id);
      return look ? { ...part, material: look.material } : part;
    });
    return {
      success: true,
      value: {
        ...posed.value,
        drawing: { model: { ...appearance.value, parts, rig: model.rig }, skin },
      },
      ...(warnings.length && { warnings }),
    };
  };
}
