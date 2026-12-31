import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieFlameCue,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { filmFinding } from "../diagnostics/filmFinding";
import { flameAir } from "./flameAir";

/**
 * Validate shot flame cues and index placement, affordance and practical light
 * lookups once so validation, ride checks, flame preparation and carried lights
 * share the same resolved emitters without repeated linear scans (#8655).
 */
export function resolveShotFlames(
  cues: NonNullable<IBinding["shot"]["flames"]>,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  lighting: IAutoMovieFilmView["lighting"],
  duration: number,
): resolveShotFlames.IResult {
  const drawsByPlacement: Map<string, IAutoMovieCompilerEnvironment.IDraw[]> =
    new Map();
  let drawsIndexed: boolean = false;
  function ensureDraws(): Map<string, IAutoMovieCompilerEnvironment.IDraw[]> {
    if (!drawsIndexed) {
      drawsIndexed = true;
      for (const draw of draws) {
        const key: string = draw.placement;
        const existing = drawsByPlacement.get(key);
        if (existing === undefined) drawsByPlacement.set(key, [draw]);
        else existing.push(draw);
      }
    }
    return drawsByPlacement;
  }
  const placementsById: Map<string, IAutoMovieEnvironment.IPlacement> =
    new Map();
  let placementsIndexed: boolean = false;
  function ensurePlacements(): Map<string, IAutoMovieEnvironment.IPlacement> {
    if (!placementsIndexed) {
      placementsIndexed = true;
      for (const placement of placements) {
        const id: string = placement.id;
        if (!placementsById.has(id)) placementsById.set(id, placement);
      }
    }
    return placementsById;
  }
  const lightsById: Map<string, IAutoMovieEnvironmentLightSet.IEmitter> =
    new Map();
  let lightsIndexed: boolean = false;
  function ensureLights(): Map<string, IAutoMovieEnvironmentLightSet.IEmitter> {
    if (!lightsIndexed) {
      lightsIndexed = true;
      if (lighting !== null && lighting.lights !== undefined) {
        for (const item of lighting.lights) {
          const id: string | undefined = item?.light?.id;
          if (id !== undefined && !lightsById.has(id))
            lightsById.set(id, item);
        }
      }
    }
    return lightsById;
  }
  const affordancesByDraw: WeakMap<
    IAutoMovieCompilerEnvironment.IDraw,
    Map<string, IAutoMovieModelPlace[]>
  > = new WeakMap();
  function affordancesFor(
    draw: IAutoMovieCompilerEnvironment.IDraw,
  ): Map<string, IAutoMovieModelPlace[]> {
    let byId = affordancesByDraw.get(draw);
    if (byId === undefined) {
      byId = new Map();
      for (const site of draw.model.affordances ?? []) {
        const list = byId.get(site.id);
        if (list === undefined) byId.set(site.id, [site]);
        else list.push(site);
      }
      affordancesByDraw.set(draw, byId);
    }
    return byId;
  }

  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const burning: resolveShotFlames.IResolvedCue[] = [];
  if (cues.length === 0) {
    return {
      errors,
      burning,
      get drawsByPlacement() {
        return ensureDraws();
      },
      get placementsById() {
        return ensurePlacements();
      },
      affordancesFor,
    };
  }
  const drawIndex = ensureDraws();
  const placementIndex = ensurePlacements();
  const ids: Set<string> = new Set();
  const lights: Set<string> = new Set();
  for (const [i, cue] of cues.entries()) {
    const beforeErrors: number = errors.length;
    const { id, node, emitter, light, seed, size, emission, on } = cue;
    function fault(
      path: string[],
      value: unknown,
      expected: string,
      reason: string,
    ): void {
      errors.push(
        filmFinding(
          "film.flame",
          "presentation",
          ["flames", i, ...path],
          value,
          expected,
          reason,
          "Correct this cue on the selected placement and light set.",
        ),
      );
    }
    if (ids.has(id))
      fault(["id"], id, "A unique shot-local cue id", "Another flame uses this id.");
    ids.add(id);
    const selected: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      drawIndex.get(node) ?? [];
    let resolvedDraw: IAutoMovieCompilerEnvironment.IDraw | undefined;
    let resolvedSite: IAutoMovieModelPlace | undefined;
    if (selected.length !== 1)
      fault(["node"], node, "One placed model", "Unknown or ambiguous placement.");
    else {
      resolvedDraw = selected[0]!;
      const sites: readonly IAutoMovieModelPlace[] =
        affordancesFor(resolvedDraw).get(emitter) ?? [];
      if (sites.length !== 1)
        fault(["emitter"], emitter, "One affordance", "Missing or ambiguous emitter.");
      else resolvedSite = sites[0]!;
    }
    if (!Number.isSafeInteger(seed) || seed < 0)
      fault(["seed"], seed, "A nonnegative safe integer", "Invalid flame seed.");
    function positive(field: string, value: number): void {
      if (value <= 0)
        fault(["size", field], value, "A positive finite value", "Invalid flame size.");
    }
    const { gravity } = flameAir(cue);
    if (gravity <= 0)
      fault(["gravity"], cue.gravity, "An acceleration above zero", "Hot gas has no direction to rise in.");
    positive("radius", size.radius);
    if (size.height !== undefined) positive("height", size.height);
    if (size.heatRelease !== undefined)
      positive("heatRelease", size.heatRelease);
    if (on && (on.start < 0 || on.start >= on.end || on.end > duration))
      fault(["on"], on, "A nonempty interval inside the shot", "Invalid burning interval.");
    let resolvedLight: IAutoMovieEnvironmentLightSet.IEmitter["light"] | null =
      null;
    if (light !== undefined) {
      const source: IAutoMovieEnvironmentLightSet.IEmitter | undefined =
        ensureLights().get(light);
      const binding: IAutoMovieEnvironmentLightSet.IPractical | null | undefined = source?.practical;
      if (binding?.entryId !== node || binding.affordanceId !== emitter)
        fault(["light"], light, "A selected practical at this emitter", "Missing or mismatched practical light.");
      else if (source!.light.type !== "point" && source!.light.type !== "spot")
        fault(["light"], light, "A point or spot light, whose intensity is in candela",
          "The luminance of the flame cannot be read from this kind of light.");
      else resolvedLight = source!.light;
      if (lights.has(light))
        fault(["light"], light, "One cue per practical light", "Another flame uses this light.");
      lights.add(light);
    }
    if ((light === undefined) === (emission === undefined))
      fault(["emission"], emission ?? null, "Either emission or a practical light", "The flame needs one emission source.");
    if (emission) {
      const { color, luminance } = emission;
      if (luminance <= 0)
        fault(["emission", "luminance"], luminance, "Positive finite luminance in cd/m²", "Invalid surface luminance.");
      if (![color.r, color.g, color.b].every((value: number): boolean => value >= 0 && value <= 1) ||
        (color.hex !== null &&
          color.hex.toLowerCase() !== AutoMovieGeometryMath.linearColorToSrgbHex(color).toLowerCase()))
        fault(["emission", "color"], color, "Linear RGB in the unit interval with a matching optional label",
          "Invalid emission color.");
    }
    if (errors.length === beforeErrors && resolvedDraw && resolvedSite) {
      burning.push({
        cue,
        draw: resolvedDraw,
        site: resolvedSite,
        light: resolvedLight,
        placement: placementIndex.get(node),
      });
    }
  }
  return {
    errors,
    burning,
    drawsByPlacement: drawIndex,
    placementsById: placementIndex,
    affordancesFor,
  };
}

export namespace resolveShotFlames {
  /** One admitted flame cue paired with its already-resolved emitter, light and placement. */
  export interface IResolvedCue {
    readonly cue: IAutoMovieFlameCue;
    readonly draw: IAutoMovieCompilerEnvironment.IDraw;
    readonly site: IAutoMovieModelPlace;
    readonly light: IAutoMovieEnvironmentLightSet.IEmitter["light"] | null;
    readonly placement: IAutoMovieEnvironment.IPlacement | undefined;
  }

  /** Indexed shot placement and affordance maps shared with carried light preparation. */
  export interface IIndex {
    readonly drawsByPlacement: ReadonlyMap<
      string,
      readonly IAutoMovieCompilerEnvironment.IDraw[]
    >;
    readonly placementsById: ReadonlyMap<
      string,
      IAutoMovieEnvironment.IPlacement
    >;
    readonly affordancesFor: (
      draw: IAutoMovieCompilerEnvironment.IDraw,
    ) => ReadonlyMap<string, readonly IAutoMovieModelPlace[]>;
  }

  /** Validated flame errors, admitted cues and shared placement indexes. */
  export interface IResult extends IIndex {
    readonly errors: readonly IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[];
    readonly burning: readonly IResolvedCue[];
  }
}
