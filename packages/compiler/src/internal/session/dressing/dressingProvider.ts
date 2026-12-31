import { AutoMovieGeometryGarment, AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsDressing } from "@automovie/physics";

import type { IWorkspaceContext } from "../../records/IWorkspaceContext";
import { RESERVE_COPY } from "../../records/RESERVE_COPY";
import { dressingCuts } from "./dressingCuts";
import { dressingFinding } from "./dressingFinding";
import { dressingScene } from "./dressingScene";
import { passDressingFindings } from "./passDressingFindings";
import { prepareDressingFields } from "./prepareDressingFields";
import { prepareDressingWearer } from "./prepareDressingWearer";
import { readDressingScope } from "./readDressingScope";
import { suppliedSection } from "./suppliedSection";
import { suppliedWearer } from "./suppliedWearer";
import { withDressingWarnings } from "./withDressingWarnings";

type Measure = (surface: IAutoMovieModelProducts["wearer"]) =>
  IAutoMovieResult<IAutoMovieModelProducts["garmentMeasurements"], IAutoMovieGeometryError, null>;
type Target = IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]>;

/** Register only the products that need a dressing. Other products read its assembled scene. */
export function dressingProvider(
  solver: IAutoMovieGarmentSolver,
  measure?: Measure,
): IAutoMovieCompilerModelProvider {
  return {
    products: {
      dressing: ["wearer", "wearerSkin", "garmentMeasurements", "section", "layers", "fit", "fittedLayers", "dressed", "scene"],
    },
    install: (registry, host) => installDressing(registry, solver, host, measure),
  };
}

/** Each session owns its cuts, support reductions and shell solutions. */
function installDressing(
  registry: IAutoMovieCompilerRegistry,
  solver: IAutoMovieGarmentSolver,
  host?: IAutoMovieCompilerModelProvider.IHost,
  measure?: Measure,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModelProvider.IView {
  const assemble: IAutoMovieCompilerModelProvider.Assemble = host
    ? host.assemble
    : (_context, input) => AutoMovieGeometryModel.assembleModel(input);
  const cut: ReturnType<typeof AutoMovieGeometryGarment.install> = AutoMovieGeometryGarment.install(
    registry,
  );
  const wearer: IQuery<ISurface, "wearer"> = registry.register<ISurface, IAutoMovieModelProducts["wearer"], IAutoMovieModelReader.Finding>(
    {
      name: "human.wearer",
      // Every row, obstacle and joint in this result belongs to the query.
      settled: true,
      execute: (
        context: IWorkspaceContext,
        key: IAutoMovieCompilerContentKey<ISurface>,
      ): IProjection<"wearer"> =>
        suppliedWearer(key.input, context[RESERVE_COPY]),
    },
  );
  const garmentMeasurements: IQuery<IAutoMovieModelProducts["wearer"], "garmentMeasurements"> | undefined = measure && registry.register<
    IAutoMovieModelProducts["wearer"], IAutoMovieModelProducts["garmentMeasurements"], IAutoMovieModelReader.Finding
  >({
    name: "human.garmentMeasurements",
    execute: (
      _context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<IAutoMovieModelProducts["wearer"]>,
    ): IProjection<"garmentMeasurements"> => {
      const measured = measure(key.input);
      if (measured.success) return { success: true, value: measured.value };
      return {
        success: false, value: null,
        errors: measured.errors.map((error) => ({
          ...dressingFinding("human.garmentMeasurements", "unsupported", ["wearer", ...error.path.split(".")],
            error.expected, error.reason),
          fix: error.fix,
        })),
      };
    },
  });
  const section: IQuery<ISection, "section"> = registry.register<ISection, IAutoMovieModelProducts["section"], IAutoMovieModelReader.Finding>(
    {
      name: "human.section",
      execute: (
        _context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<ISection>,
      ): IProjection<"section"> => {
        const input: ISection = key.input;
        return suppliedSection(
          input.wearer,
          input.vertices,
          input.name,
          input.center,
        );
      },
    },
  );
  const wear = AutoMoviePhysicsDressing.installGarmentWear(registry, solver);
  const placement: IQuery<IPlacement, "layers"> = registry.register<
    IPlacement, IAutoMovieModelProducts["layers"], IAutoMovieModelReader.Finding, IAutoMovieModelProducts["layers"] | null
  >(
    {
      name: "human.layers",
      execute: (
        context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<IPlacement>,
      ): IProjection<"layers"> => {
        const { neutral, supports, cuts, centers, vertices, stance, deviation }: IPlacement = key.input;
        const kept = wear?.(context);
        return AutoMoviePhysicsDressing.placeDressingLayers(
          neutral,
          supports,
          cuts,
          centers,
          vertices,
          kept?.solver,
          stance,
          deviation,
          kept?.bear,
        );
      },
    },
  );
  const covering = registry.register<
    AutoMoviePhysicsDressing.coverDressing.IInput, AutoMoviePhysicsDressing.coverDressing.IOutput, IAutoMovieModelReader.Finding, AutoMoviePhysicsDressing.coverDressing.IOutput
  >(
    {
      name: "human.covered",
      execute: (
        context: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<AutoMoviePhysicsDressing.coverDressing.IInput>,
      ): ReturnType<typeof AutoMoviePhysicsDressing.coverDressing> => AutoMoviePhysicsDressing.coverDressing(key.input, solver, context.work?.()),
    },
  );
  return (
    request: IAutoMovieCompilerRequest,
  ): IAutoMovieCompilerModelProvider.IView => {
    function product<const Request extends IAutoMovieCompilerModel.IProduct>(
      ...args: Request
    ): IAutoMovieResult<
      IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
      IAutoMovieModelProducts[Request[1]["type"]] | null
    > {
      const [source, demand]: IAutoMovieCompilerModel.IProduct = args;
      const bound = typeof source !== "string" && "type" in source && source.type === "dressing"
        ? request.with(source) : request;
      return bound.run<
        IAutoMovieModelProducts[Request[1]["type"]], IAutoMovieModelReader.Finding, IAutoMovieModelProducts[Request[1]["type"]] | null
      >(
        typeof source === "string" ? { selection: { target: "dressing", id: source } }
          : "target" in source ? { selection: source } : { selection: { target: "dressing", id: "id" in source ? source.id : "" } },
        (
          context: IAutoMovieCompilerQueryContext,
        ): IProjection<Request[1]["type"]> => {
          // Each projection observes the fields it actually needs, once in this request.
          function assembleScene(
            draft: IAutoMovieResult<IAutoMovieCompilerModelProvider.IAssembly,
              IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
              IAutoMovieCompilerModelProvider.IAssembly | null>,
          ): IProjection<"scene"> {
            if (!draft.value) return passDressingFindings<never>(draft, null);
            const made = assemble(context, draft.value);
            return passDressingFindings(draft, made.value, made);
          }
          type Dressing = IAutoMovieCompilerQueryContext.IMember<IAutoMovieDressing>;
          const { dressing, wearerOfDressing, layersOfDressing, stanceOfDressing } = prepareDressingFields(findDressing);
          function findDressing(): Dressing | undefined {
            if (typeof source === "string")
              return context.member("dressing", source);
            if ("target" in source && source.target === "dressing")
              return context.member("dressing", source.id, source.scope);
            if ("type" in source && source.type === "dressing")
              return context.member("dressing", source.id);
            return undefined;
          }
          function surface(): ISurface | undefined {
            const input = wearerOfDressing();
            return input?.type === "surface" ? input : undefined;
          }
          let vertices: readonly number[] | undefined;
          let neutralWearer: IProjection<"wearer"> | undefined;
          let placed: IProjection<"layers"> | undefined;
          function placedLayers(): IProjection<"layers"> {
            placed ??= results.layers!();
            return placed;
          }
          const local = [
            ...(typeof source !== "string" && "target" in source ? source.scope ?? [] : []),
            { type: "dressing" as const, id: dressing()?.id ?? "" },
          ];
          function selection(target: Exclude<Target, { type: "surface" }>, layer?: string) {
            const owners = layer === undefined ? local : [...local, { type: "layer" as const, id: layer }];
            const type = target.type === "reference" ? target.target : target.type;
            const stated = target.type === "reference" ? target.scope : owners;
            const scope = readDressingScope(owners, stated, (path) =>
              context.member(type, target.id, path) ? path : undefined);
            return { target: type, id: target.id, scope: scope ?? stated ?? [] };
          }
          // A model product already has a public location. Rebind it at this occurrence
          // before handing the relative result back to the enclosing request.
          function projected<T>(
            result: IAutoMovieResult<T, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, T | null>,
          ): IAutoMovieResult<T, ReturnType<typeof dressingFinding>, null> {
            const relative = (item: IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>): ReturnType<typeof dressingFinding> => ({
              ...dressingFinding(item.producer, item.kind,
                item.segments[0] === "stance" || item.segments[0] === "deviation"
                  ? item.segments : ["wearer", ...item.segments],
                item.expected, item.reason,
                typeof item.value === "string" || typeof item.value === "number" ? item.value : null),
              fix: item.fix, severity: item.severity,
              ...(item.causes && { causes: item.causes.map((cause) => ({
                ...dressingFinding(cause.producer, "unsupported", cause.segments, cause.expected, cause.reason),
                kind: cause.kind, fix: cause.fix, severity: cause.severity,
              })) }),
            });
            const notes = result.warnings?.length ? { warnings: result.warnings.map(relative) } : {};
            return result.success ? { success: true, value: result.value, ...notes }
              : { success: false, value: null, errors: result.errors.map(relative), ...notes };
          }
          let drawing: IAutoMovieModelProducts.IWearerDrawing | undefined;
          const stance = () => demand.type === "wearer" && demand.stance !== undefined
            ? demand.stance : stanceOfDressing();
          function resolveWearer(): IProjection<"wearer"> {
            const target = wearerOfDressing();
            if (!target) return unavailable("wearer", "a registered dressing");
            const values = stance();
            const draw = demand.type === "scene" || demand.type === "fittedLayers" ||
              (demand.type === "wearer" && demand.draw);
            const result = target.type === "surface" ? wearer(context, { input: target })
              : projected(bound.model.product(selection(target), {
                  type: "wearer", ...(values && { stance: values }), ...(draw && { draw: true }),
                }));
            if (!result.success) return result;
            const { drawing: model, ...neutral } = result.value;
            vertices = target.type === "surface" ? target.vertices : neutral.vertices;
            drawing = model;
            if (values?.length && !neutral.skin)
              told.push({
                ...dressingFinding("dressing.wearer", "unsupported", ["stance"], "an articulated wearer",
                  "The supplied surface has no moving skin. The stance was left out."),
                severity: "warning",
              });
            return { ...result, value: demand.type === "wearer" ? result.value : neutral };
          }
          let draft: IProjection<"wearer"> | undefined;
          function landmarks(target: Target | undefined, layer: string): IAutoMovieModelProducts["wearer"]["joints"] | undefined {
            if (!target && !stance()?.length) return results.wearer!().value?.joints;
            if (!target && draft) return draft.value?.joints;
            const subject = target ?? wearerOfDressing();
            if (!subject) return undefined;
            const result = hear(subject.type === "surface" ? wearer(context, { input: subject })
              : projected(bound.model.product(selection(subject, target && layer), { type: "wearer" })));
            if (!target) draft = result;
            return result.value?.joints;
          }
          const measured = new Map<string, IProjection<"section">>();
          function readSection(name: string, target?: Target, layer?: string): IProjection<"section"> {
            if (target) return measureSection(name, target, layer);
            let result = measured.get(name);
            if (!result) {
              result = measureSection(name, wearerOfDressing());
              measured.set(name, result);
            }
            return result;
          }
          function measureSection(name: string, target?: Target, layer?: string): IProjection<"section"> {
            if (!target) return unavailable("section", "a wearer");
            if (target.type !== "surface")
              return projected(bound.model.product(selection(target, layer), { type: "section", name }));
            const center = target.sections && Object.hasOwn(target.sections, name)
              ? target.sections[name] : undefined;
            if (!center) return unavailable("section", `a measured centre for ${name}`);
            const neutral = wearer(context, { input: target });
            if (!neutral.success) return neutral;
            return section(context, { input: {
              wearer: neutral.value, vertices: target.vertices, name, center,
            } });
          }
          const told: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
          function hear<Result extends { readonly warnings?: readonly (typeof told)[number][] }>(
            result: Result,
          ): Result {
            told.push(...result.warnings ?? []);
            return result;
          }
          let releaseBody: (() => void) | undefined;
          const results: IProjections = {
            wearer: (): IProjection<"wearer"> => {
              neutralWearer ??= resolveWearer();
              return neutralWearer;
            },
            wearerSkin: (): IProjection<"wearerSkin"> => {
              const target = wearerOfDressing();
              if (!target || target.type === "surface") return unavailable("wearerSkin", "a weighted wearer");
              const deviation = (demand.type === "wearerSkin" ? demand.deviation : undefined)
                ?? dressing()?.field("deviation")?.value;
              return projected(bound.model.product(selection(target), {
                type: "wearerSkin", ...(deviation !== undefined && { deviation }),
              }));
            },
            garmentMeasurements: (): IProjection<"garmentMeasurements"> => {
              if (!garmentMeasurements)
                return unavailable("garmentMeasurements", "an anatomical measurement provider");
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success) return neutral;
              return garmentMeasurements(context, { input: neutral.value });
            },
            section: (): IProjection<"section"> => demand.type === "section"
              ? readSection(demand.name) : unavailable("section", "a section name"),
            layers: (): IProjection<"layers"> => {
              const member: ReturnType<typeof dressing> = dressing();
              const layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]> | undefined =
                layersOfDressing();
              if (!member || !layers)
                return unavailable("layers", "a registered dressing");
              if (!layers.length) {
                // A supplied mesh is already here. Report its defects even without
                // a cut, but do not construct a registered body for an empty list.
                if (surface()) {
                  const neutral = hear(results.wearer!());
                  if (!neutral.success)
                    return { success: false, value: null, errors: neutral.errors };
                }
                return { success: true, value: [] };
              }
              const cuts: ReturnType<typeof dressingCuts> = hear(dressingCuts(context, [
                ...(typeof source !== "string" && "target" in source ? (source.scope ?? []) : []),
                { type: "dressing", id: member.id },
              ], layers, cut, landmarks, readSection));
              const neutral: IProjection<"wearer"> = hear(results.wearer!());
              const untold = cuts.success ? [] : cuts.errors;
              if (!neutral.success)
                return { success: false, value: null, errors: [...untold, ...neutral.errors] };
              // The person stands there without the garments that cannot be worn.
              if (!cuts.value.length)
                return { success: false, value: [], errors: untold };
              const centers: Record<string, IAutoMovieVector3> = {};
              const sections: ISurface["sections"] = surface()?.sections;
              for (const { at } of layers)
                if (
                  "type" in at && at.type === "section" && sections && Object.hasOwn(sections, at.name)
                )
                  Object.defineProperty(centers, at.name, { value: sections[at.name], enumerable: true });
              for (const { at } of layers) {
                if (!("type" in at) || at.type !== "section" || Object.hasOwn(centers, at.name)) continue;
                const rings = neutral.value.rings;
                const ring = rings && Object.hasOwn(rings, at.name) ? rings[at.name] : undefined;
                const center = ring && stance()?.length ? AutoMovieGeometryGarment.ringCenter(ring)
                  : hear(readSection(at.name)).value?.center;
                if (center) Object.defineProperty(centers, at.name, { value: center, enumerable: true });
              }
              const placed: IProjection<"layers"> = placement(context, { input: {
                neutral: neutral.value, cuts: cuts.value.map(({ cut }) => cut), centers, vertices,
                stance: (neutral.value.skin ? stance() : undefined) ?? [],
                deviation: member.field("deviation")?.value,
                supports: cuts.value.map((
                  { layer: index },
                ): IPlacement["supports"][number] => {
                  const { id, at, clearance, fabric, stretch, fastened, gravity, moves } = layers[index]!;
                  return {
                    index, id, at, clearance, fabric, stretch,
                    ...(fastened && { fastened }), ...(gravity && { gravity }), ...(moves && { moves }),
                  };
                }),
              } });
              return untold.length
                ? passDressingFindings<IAutoMovieModelProducts["layers"]>({ success: false, value: null, errors: untold }, placed.value, placed)
                : placed;
            },
            fittedLayers: (): IProjection<"fittedLayers"> => {
              const layers = hear(placedLayers());
              const scene = hear(results.scene!());
              const fit = hear(results.fit!());
              if (layers.success && scene.success && fit.success)
                return { success: true, value: { layers: layers.value, scene: scene.value, fit: fit.value } };
              // Both branches carry the same placement findings by reference.
              const errors = new Set([layers, scene, fit].flatMap((part) => part.success ? [] : part.errors));
              return { success: false, value: null, errors: [...errors] };
            },
            fit: (): IProjection<"fit"> => {
              const placed: IProjection<"layers"> = placedLayers();
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success)
                return placed.success ? neutral : passDressingFindings<IAutoMovieModelProducts["fit"]>(placed, null);
              const member: ReturnType<typeof dressing> = dressing()!;
              const declared = layersOfDressing()!;
              if (
                !placed.value ||
                (declared.length > 0 && !placed.success && placed.value.length === 0)
              )
                return passDressingFindings<IAutoMovieModelProducts["fit"]>(placed, null);
              const fit = AutoMoviePhysicsDressing.bindDressingFit(neutral.value, declared, placed.value,
                member.field("coverage")?.value, vertices, undefined, solver);
              if (
                declared.length > 0 && !fit.success && fit.value.layers.length === 0
              )
                return passDressingFindings<IAutoMovieModelProducts["fit"]>(placed, null, fit);
              if (!neutral.value.skin)
                return passDressingFindings(placed, fit.value, fit);
              return passDressingFindings(placed, {
                ...fit.value,
                wearer: { skin: neutral.value.skin, obstacles: (neutral.value.obstacles ?? []).map(({ id }) => id) },
              }, fit);
            },
            scene: (): IProjection<"scene"> => {
              const member = dressing();
              if (!member) return unavailable("scene", "a registered dressing");
              const dressed = results.dressed!();
              if (!dressed.value) return passDressingFindings<IAutoMovieModelProducts["scene"]>(dressed, null);
              // Use the carrier rows read by placement and the stance stored
              // with its surfaces. The display may carry fewer contact faces.
              const carrier = results.wearer!().value!;
              const skin = drawing && (carrier.skin === undefined || drawing.skin === carrier.skin)
                ? prepareDressingWearer(
                    drawing.model, carrier.positions, dressed.value.layers[0]?.stance,
                    drawing.skin, carrier.indices, context,
                  )
                : null;
              if (carrier.skin && !skin)
                return passDressingFindings<IAutoMovieModelProducts["scene"]>(dressed, null,
                  unavailable("scene", "the weighted mesh of the selected carrier"));
              return assembleScene(passDressingFindings(dressed,
                dressingScene(member.id, layersOfDressing()!, dressed.value, skin, (warning) => told.push(warning))));
            },
            dressed: (): IProjection<"dressed"> => {
              const placed: IProjection<"layers"> = placedLayers();
              const neutral: IProjection<"wearer"> = results.wearer!();
              if (!neutral.success)
                return placed.success ? neutral : passDressingFindings<IAutoMovieModelProducts["dressed"]>(placed, null);
              if (!placed.value)
                return passDressingFindings<IAutoMovieModelProducts["dressed"]>(placed, null);
              const { positions, indices, physicalVertices }: IAutoMovieModelProducts["wearer"] = neutral.value;
              const member: ReturnType<typeof dressing> = dressing()!;
              const coverage: IAutoMovieDressing["coverage"] = member.field("coverage")?.value;
              const covered: ReturnType<typeof AutoMoviePhysicsDressing.coverDressing> = coverage ? covering(context, { input: {
                neutral: neutral.value, declared: layersOfDressing()!, placed: placed.value, coverage, vertices,
              } }) : { success: true, value: { layers: placed.value, report: null, coverage: [] } };
              // An articulated scene draws its carrier directly. If the skin
              // cannot be prepared the scene reports the missing carrier.
              const drawBody = demand.type === "dressed" || !neutral.value.skin;
              const work = drawBody && context.work?.();
              if (work) {
                const slots = positions.length + indices.length;
                work.debit("operations", slots);
                work.debit("traversed", 8 * slots);
                releaseBody = work.reserve(8 * slots);
              }
              return passDressingFindings(placed, {
                body: drawBody ? [{
                  positions: Array.from(positions), indices: Array.from(indices), normals: null, uvs: null, skin: null,
                  ...(physicalVertices ? { physicalVertices } : {}),
                }] : [],
                ...covered.value,
              }, covered);
            },
          };
          function read<Name extends keyof IAutoMovieModelProducts>(
            name: Name,
          ): IProjection<Name> {
            const operation: (() => IProjection<Name>) | undefined = results[name];
            if (!operation)
              return unavailable(name, `supported dressing ${name} inputs`);
            const result: IProjection<Name> = operation();
            // A product that hands the same finding on itself keeps its own.
            const known: Set<string> = new Set((result.warnings ?? []).map((
              { segments, reason },
            ) => [...segments, reason].join(".")));
            return withDressingWarnings(told.filter(({ segments, reason }) => {
              const key: string = [...segments, reason].join(".");
              return !known.has(key) && known.add(key);
            }), result);
          }
          try {
            return read<Request[1]["type"]>(demand.type);
          } finally {
            releaseBody?.();
          }
        },
      );
    }
    return { product };
  };
}

type ISurface = IAutoMovieCompilerQueryContext.IData<IAutoMovieDressingSurface>;

interface IPlacement {
  readonly vertices: readonly number[] | undefined;
  readonly neutral: IAutoMovieModelProducts["wearer"];
  readonly supports: Parameters<typeof AutoMoviePhysicsDressing.placeDressingLayers>[1];
  readonly cuts: Parameters<typeof AutoMoviePhysicsDressing.placeDressingLayers>[2];
  readonly centers: Readonly<Record<string, IAutoMovieVector3>>;
  readonly stance: IAutoMovieModelProducts.ILayer["stance"];
  readonly deviation: number | undefined;
}

interface ISection {
  readonly wearer: IAutoMovieModelProducts["wearer"];
  readonly vertices: readonly number[] | undefined;
  readonly name: string;
  readonly center: IAutoMovieVector3;
}

/** Products that are drawn as well as they can be beside what is wrong with them. */
type AutoMovieDrawnProduct = "layers" | "fit" | "scene" | "dressed";

type IProjection<Name extends keyof IAutoMovieModelProducts> = IAutoMovieResult<
  IAutoMovieModelProducts[Name], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModelProducts[Name & AutoMovieDrawnProduct] | null
>;

type IQuery<Key, Name extends keyof IAutoMovieModelProducts> = (
  context: IAutoMovieCompilerQueryContext,
  key: IAutoMovieCompilerContentKey<Key>,
) => IProjection<Name>;

type IProjections = {
  [Name in keyof IAutoMovieModelProducts]?: () => IProjection<Name>;
};

function unavailable(
  name: string,
  expected: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>> {
  return {
    success: false,
    value: null,
    errors: [
      dressingFinding(
        "dressing." + name,
        "unsupported",
        [],
        expected,
        `Cannot resolve ${name} without ${expected}.`,
      ),
    ],
  };
}
