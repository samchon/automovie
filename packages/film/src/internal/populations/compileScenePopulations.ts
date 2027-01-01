import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryPopulationRuntime,
  AutoMovieGeometryWorld,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieConstraintError,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
  IAutoMovieScenePopulation,
} from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { causedFinding } from "../diagnostics/causedFinding";
import { filmFinding } from "../diagnostics/filmFinding";
import type { IScenePopulations } from "./IScenePopulations";
import type { preparePopulationModels } from "./preparePopulationModels";
import { readPopulationPlace } from "./readPopulationPlace";
import { seatScenePopulation } from "./seatScenePopulation";

type ISegments = readonly (string | number)[];

interface IRow {
  /** Index of the crowd in the scene. */
  readonly index: number;
  readonly design: IAutoMoviePopulationDesign;
  readonly declared: IAutoMovieScenePopulation;
  readonly motions: readonly IAutoMovieFormationMotion[];
  /** Index in the declaration of each hero of the design, which leaves out heroes without a body. */
  readonly heroPlaces: readonly number[];
  /** The seats, or null for a crowd in its own layout. */
  readonly seats: readonly IScenePopulations.ISeat[] | null;
}

/**
 * Compile the crowds of one scene in one environment.
 *
 * The seats, the ground, the ways and the models are found once here, and one
 * inventory compiles all crowds with them. Marks become cues of single members.
 * Whatever a crowd cannot have is told at its place in the scene, and the rest of
 * it is compiled.
 */
export function compileScenePopulations(
  request: Pick<IAutoMovieCompilerRequest, "environment">,
  modelOf: ReturnType<typeof preparePopulationModels>,
  { declared, environment, bodies, rides }: IScenePopulations.IRequest,
): IScenePopulations {
  const found: IFindings = { errors: [], warnings: [] };
  function tell(segments: ISegments, value: unknown, reason: string, fix: string): void {
    found.errors.push(filmFinding(
      "film.prepare", "edit", ["scene", "populations", ...segments], value,
      "A crowd that the scene can show as declared", reason, fix,
    ));
  }
  function pass(segments: ISegments, value: unknown, cause: IAutoMovieCompilerFinding): void {
    (cause.severity === "warning" ? found.warnings : found.errors).push(causedFinding(
      "film.prepare", cause.kind === "stale" ? "stale" : "service",
      ["scene", "populations", ...segments], value, cause,
    ));
  }
  const place: readPopulationPlace.IPlace | null = environment &&
    readPopulationPlace(request, environment.compiled, (cause) =>
      pass([], environment.id, cause));
  // Every seated design in this request uses the same ordered ground patches.
  let groundSample: ReturnType<typeof AutoMovieGeometryWorld.prepareGroundSample> | undefined;
  const prepareGround: typeof AutoMovieGeometryWorld.prepareGroundSample = (surfaces) => {
    groundSample ??= AutoMovieGeometryWorld.prepareGroundSample(surfaces);
    return groundSample;
  };
  const models: Map<string, IAutoMovieModel> = new Map();
  const modelDigests: Map<string, string> = new Map();
  const projectionRadii: Map<string, number> = new Map();
  /** Publication behind each model id of the inventory, null for one that is not drawn. */
  const bound: Map<string, string | null> = new Map();

  const rows: readonly IRow[] = declared.map(({ declared: input, models: sources }, index): IRow => {
    const population: IAutoMovieScenePopulation = detach(input);
    const own: Map<string, string> = new Map();
    /** Id of a model in the inventory. Two crowds may mean different models by one id. */
    function nameOf(id: string): string {
      let name: string | undefined = own.get(id);
      if (name !== undefined) return name;
      const source = sources.get(id);
      const model: preparePopulationModels.IModel | null = source
        ? modelOf(source, (cause) => pass([index, "models"], id, cause))
        : null;
      const key: string | null = model && model.key;
      name = id;
      while (bound.has(name) && bound.get(name) !== key)
        name = `${population.design.id}/${name}`;
      own.set(id, name);
      bound.set(name, key);
      if (model) {
        models.set(name, model.model);
        modelDigests.set(name, model.digest);
        if (model.radius > 0) projectionRadii.set(name, model.radius);
      }
      return name;
    }
    const { lod, prototypes } = population.design;
    const heroPlaces: number[] = [];
    const heroes = (population.design.heroes ?? []).filter(({ actor }, at): boolean => {
      if (bodies.has(actor)) return heroPlaces.push(at) > 0;
      tell([index, "design", "heroes", at, "actor"], actor,
        `No body "${actor}" is in the staging, so the crowd keeps the member.`,
        "Name a body of the staging of this scene.");
      return false;
    });
    const design: IAutoMoviePopulationDesign = {
      ...population.design,
      model: nameOf(population.design.model),
      ...(lod && { lod: lod.map((tier) => ({ ...tier, model: nameOf(tier.model) })) }),
      ...(prototypes && {
        prototypes: prototypes.map((prototype) => ({
          ...prototype,
          model: nameOf(prototype.model),
          ...(prototype.lod && {
            lod: prototype.lod.map((tier) => ({ ...tier, model: nameOf(tier.model) })),
          }),
        })),
      }),
      heroes,
    };
    const binding = design.place;
    const at: ISegments = [index, "design", "place"];
    if (binding && !environment)
      tell(at, binding.environment,
        "The scene has no environment, so the crowd keeps its own layout.",
        "Give the scene the environment that the crowd names.");
    else if (binding && environment && binding.environment !== environment.id)
      tell([...at, "environment"], binding.environment,
        `The scene stands in "${environment.id}". The crowd is placed there.`,
        "Name the environment of the scene.");
    const seated = place && seatScenePopulation(design, place, (reason) =>
      tell(at, design.id, reason, "Name enough free anchors, or ask for fewer members."), prepareGround);
    const stands: boolean = standsOnGround(design);
    if (place && stands)
      for (const id of place.ground().pierced)
        tell([index, "design"], id,
          `The ground "${id}" has an opening. A member over it stands at the height of the ground around it.`,
          "Keep the members off the opening.");
    const motions = (population.motions ?? []).map((cue): IAutoMovieFormationMotion => ({
      ...cue,
      formation: design.id,
    }));
    if (seated && stands)
      population.motions?.forEach(({ layout }, cue): void => {
        if (layout)
          tell([index, "motions", cue, "layout"], design.id,
            "Seated members have the heights of their seats, so this layout puts them at the height of the anchor.",
            "Give the members that leave their seats a crowd of their own.");
      });
    return {
      index,
      design: seated?.design ?? design,
      declared: population,
      motions,
      heroPlaces,
      seats: seated?.seats ?? null,
    };
  });

  // The seating has told of a crowd that got no seat at all.
  const compiled: readonly IRow[] = rows.filter(({ seats }) => seats?.length !== 0);
  const motions: readonly IAutoMovieFormationMotion[] =
    compiled.flatMap((row) => row.motions);
  const routes: ReadonlySet<string> = new Set([
    ...compiled.flatMap(({ design }) => [
      design.layout,
      ...(design.blocks ?? []).map(({ layout }) => layout),
    ]),
    ...motions.flatMap(({ layout }) => layout ? [layout] : []),
  ].flatMap(routeOf));
  const grounded: boolean = compiled.some(({ design }) => standsOnGround(design));
  const inventory = AutoMovieGeometryPopulationRuntime.populationInventory({
    populations: compiled.map(({ design }) => design),
    models,
    modelDigests,
    projectionRadii,
    motions,
    ...(place && {
      place: {
        ways: place.ways(routes),
        ...(grounded && { surfaces: place.ground().surfaces }),
      },
    }),
  });
  /** Tell what Geometry says of a list at the place where the scene states it. */
  function translate(
    errors: readonly IAutoMovieConstraintError[],
    locate: (path: ISegments) => ISegments | null,
  ): void {
    for (const { path, value, expected, reason, fix } of errors) {
      const segments: ISegments | null = locate(segmentsOf(path));
      if (segments)
        found.errors.push(filmFinding(
          "film.prepare", "edit", ["scene", "populations", ...segments],
          value, expected, reason, fix,
        ));
    }
  }
  if (!inventory.success)
    translate(inventory.errors, ([list, position, ...rest]): ISegments | null => {
      if (list === "projectionRadii")
        // The binding or the compilation of the model has told that it is missing.
        return bound.get(String(position)) === null ? null : [];
      const row: IRow | undefined = compiled[Number(position)];
      if (!row) return [];
      const [field, at, ...inner] = rest;
      if (row.seats && (field === "layout" || field === "count"))
        return [row.index, "design", "place"];
      return field === "heroes" && at !== undefined
        ? [row.index, "design", field, row.heroPlaces[Number(at)]!, ...inner]
        : [row.index, "design", ...rest];
    });

  const last: ReadonlyMap<string, IRow> =
    new Map(compiled.map((row) => [row.design.id, row]));
  const crowds: IScenePopulations.IHeld[] = [];
  for (const row of compiled) {
    const record: IAutoMovieCompiledPopulation | undefined =
      inventory.value[row.design.id];
    // Of two crowds with one id the inventory keeps the last and tells it.
    if (!record || last.get(row.design.id) !== row) continue;
    const marked = AutoMovieGeometryPopulationFormation.compileFormationStageMarks(
      record,
      row.declared.marks ?? [],
    );
    if (!marked.success)
      translate(marked.errors, ([, ...rest]) => [row.index, "marks", ...rest]);
    const riders: readonly IScenePopulations.ISeat[] =
      (row.seats ?? []).filter(({ slot, path }) => slot < record.count && rides(path));
    crowds.push({
      crowd: {
        record,
        models: new Map(record.prototypes.flatMap(({ lod }) =>
          lod.flatMap(({ model, runtimeModel }): [string, IAutoMovieModel][] => {
            const drawn: IAutoMovieModel | undefined = models.get(model);
            return drawn ? [[runtimeModel, drawn]] : [];
          }))),
        motions: row.motions,
        slotMotions: [
          ...(row.declared.slotMotions ?? []).map((cue): IAutoMovieFormationSlotMotion => ({
            ...cue,
            formation: record.id,
          })),
          ...marked.value,
        ],
        riders: riders.map(({ slot }) => slot),
      },
      riders,
    });
  }
  return { ...found, crowds };
}

/** Take a declaration out of its projection, whose lists are read-only. */
function detach(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieScenePopulation>,
): IAutoMovieScenePopulation;
function detach(input: unknown): unknown {
  return AutoMovieGeometryPlainContentOperations.copyPlainContent(input);
}

/** Whether the design or its place asks for the ground under each member. */
function standsOnGround(design: IAutoMoviePopulationDesign): boolean {
  return design.grounded === true || design.place?.ground === true;
}

/** The route that a layout follows, if any. */
function routeOf(layout: IAutoMoviePopulationLayout): readonly string[] {
  return layout.kind === "path" && "route" in layout.along ? [layout.along.route] : [];
}

/** Read the segments of a path below `$input`, such as `$input.sets[2].marks[0].slot`. */
function segmentsOf(path: string): ISegments {
  return [...path.slice("$input".length).matchAll(/\.([^.[\]]+)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]/gu)].map(
    ([, name, index, quoted]): string | number =>
      name ?? (index === undefined ? JSON.parse(quoted!) as string : Number(index)),
  );
}
