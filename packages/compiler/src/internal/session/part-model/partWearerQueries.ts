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

import type { IWorkspaceContext } from "../../records/IWorkspaceContext";
import { RESERVE_COPY } from "../../records/RESERVE_COPY";
import { dressingFinding } from "../dressing/dressingFinding";
import { withDressingWarnings } from "../dressing/withDressingWarnings";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import type { PART_WEARER_PRODUCTS } from "./PART_WEARER_PRODUCTS";
import { openPartQuery } from "./openPartQuery";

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

interface IPose {
  readonly key: IPartModelKey;
  readonly stance?: IAutoMovieCompilerModel.IWearer["stance"];
}

/** Share rest geometry across pose and reduction requests. A ring measurement needs neither. */
export function partWearerQueries(
  registry: IAutoMovieCompilerRegistry,
  open: () => IPartModelQueries,
) {
  const prepare = openPartQuery<IBinding, Carrier, IAutoMovieModelReader.Finding>(registry, () => ({
    name: "partModel.wearer",
    frozen: true,
    settled: true,
    execute: (_context, { input: { layout, scene, rig, surface } }) =>
      AutoMovieGeometryGarment.preparePartWearer(layout, scene, rig, surface),
  }));
  const measure = openPartQuery<
    { name: string; ring: IAutoMovieGarmentRing },
    IAutoMovieModelProducts["section"],
    IAutoMovieModelReader.Finding
  >(registry, () => ({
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
  }));
  const reduce = openPartQuery<
    { mesh: Carrier["mesh"]; deviation: number },
    Pick<IAutoMovieModelProducts.IWearerSkin, "vertices" | "indices">,
    IAutoMovieModelReader.Finding
  >(registry, () => ({
    name: "partModel.wearerContact",
    execute: (context, { input: { mesh, deviation } }) => {
      const shared = AutoMovieGeometryGarment.garmentWearerRows(mesh);
      const work = context.work?.();
      const bytes = mesh.indices!.length * Uint32Array.BYTES_PER_ELEMENT;
      const reduced = 8 * (Math.ceil(mesh.positions.length / 3) + mesh.indices!.length);
      if (shared) {
        work?.debit("operations", mesh.indices!.length);
        work?.debit("traversed", bytes);
      }
      const copy = shared ? work?.reserve(bytes) : undefined;
      let release: (() => void) | undefined;
      let adopt: ReturnType<NonNullable<IWorkspaceContext[typeof RESERVE_COPY]>> | undefined;
      try {
        const indices = shared ? Uint32Array.from(mesh.indices!, (i) => shared[i]!) : mesh.indices!;
        adopt = (context as IWorkspaceContext)[RESERVE_COPY]?.(reduced, true);
        if (!adopt) release = work?.reserve(reduced);
        const value = AutoMovieGeometryMeshReduction.reduce(mesh.positions, indices, deviation, work);
        adopt?.(value);
        adopt = undefined;
        return { success: true, value };
      } finally {
        adopt?.();
        release?.();
        copy?.();
      }
    },
  }));
  const selected = openPartQuery<IPartModelKey, Carrier, IAutoMovieModelReader.Finding>(registry, () => ({
    name: "partModel.wearerCarrier",
    frozen: true,
    settled: true,
    execute: (context, { input }) => readCarrier(context, input),
  }));
  const pose = openPartQuery<IPose, IAutoMovieModelProducts["wearer"], IAutoMovieModelReader.Finding>(registry, () => ({
    name: "partModel.posedWearer",
    frozen: true,
    settled: true,
    execute(context, { input: { key, stance } }) {
      const source = selected(context, { input: key });
      if (!source.success) return source;
      const carrier = source.value;
      const root = open().boundRoot(context, key).value;
      const assembly = root?.part.type === "assembly" ? root.part : undefined;
      const rings = AutoMovieGeometryGarment.readPartRings(
        assembly?.wearerRings, root?.values ?? {}, root?.draw?.units ?? assembly?.draw?.units ?? {},
        carrier.mesh.indices!.length / 3,
      );
      if (!rings.success) return withDressingWarnings(source.warnings, rings);
      return withDressingWarnings(
        [...source.warnings ?? [], ...rings.warnings ?? []],
        AutoMovieGeometryGarment.posePartWearer(carrier, rings.value, { stance }),
      );
    },
  }));
  // The drawn model and skin are in rest coordinates, independent of stance.
  const drawing = openPartQuery<
    IPartModelKey,
    NonNullable<IAutoMovieModelProducts["wearer"]["drawing"]>,
    IAutoMovieModelReader.Finding
  >(registry, () => ({
    name: "partModel.wearerDrawing",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const source = selected(context, { input });
      if (!source.success) return source;
      const appearance = open().appearance(context, input);
      if (!appearance.success) return { ...appearance, value: null };
      const painted = new Map(appearance.value.parts.map((part) => [part.id, part]));
      const { model, skin } = source.value;
      const parts = model.parts.map((part) => {
        const look = painted.get(part.id);
        return look ? { ...part, material: look.material } : part;
      });
      return { success: true, value: { model: { ...appearance.value, parts, rig: model.rig }, skin } };
    },
  }));

  function readCarrier(
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ): IAutoMovieResult<Carrier, Finding, null> {
    const queries = open();
    const compiled = queries.compile(context, key, "omit");
    if (!compiled.success) return { ...compiled, value: null };
    // The structural compilation above already carries the binding findings.
    const root = queries.boundRoot(context, key).value;
    const assembly = root?.part.type === "assembly" ? root.part : undefined;
    const { features, links, rootLink } = compiled.value;
    const surface = queries.drawing(context, key);
    if (!surface.success) return { ...surface, value: null };
    const made = queries.rig(context, compiled.value, []);
    const warnings: Finding[] = [...surface.warnings ?? []];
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
      layout: { features, links, rootLink }, scene: surface.value.scene, rig: made.value,
      ...(assembly?.wearerSurface !== undefined && { surface: assembly.wearerSurface }),
    } });
    return withDressingWarnings(warnings, carrier);
  }
  return (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    demand: Demand,
  ): IAutoMovieResult<IAutoMovieModelProducts[Product], Finding, null> => {
    if (demand.type === "section") {
      const bound = open().boundRoot(context, key);
      if (!bound.success && bound.value === null) return { ...bound, value: null };
      const root = bound.value;
      const assembly = root?.part.type === "assembly" ? root.part : undefined;
      const rings = AutoMovieGeometryGarment.readPartRings(
        assembly?.wearerRings, root?.values ?? {}, root?.draw?.units ?? assembly?.draw?.units ?? {},
        undefined, demand.name,
      );
      const result = rings.success
        ? withDressingWarnings(rings.warnings, measure(context, {
            input: { name: demand.name, ring: rings.value[demand.name]! },
          }))
        : rings;
      if (bound.success) return withDressingWarnings(bound.warnings, result);
      return withDressingWarnings<IAutoMovieModelProducts["section"], Finding, null>(bound.warnings, {
        success: false, value: null,
        errors: result.success ? bound.errors : [...bound.errors, ...result.errors],
        ...(result.warnings && { warnings: result.warnings }),
      });
    }
    if (demand.type === "wearerSkin") {
      const source = selected(context, { input: key });
      if (!source.success) return source;
      const { mesh, rest, frames } = source.value;
      const warnings: Finding[] = [...source.warnings ?? []];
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
    const posed = pose(context, { input: { key, ...(demand.stance?.length && { stance: demand.stance }) } });
    if (!posed.success || !demand.draw) return posed;
    const drawn = drawing(context, { input: key });
    if (!drawn.success) return { ...drawn, warnings: posed.warnings };
    return { ...posed, value: { ...posed.value, drawing: drawn.value } };
  };
}
