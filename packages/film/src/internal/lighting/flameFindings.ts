import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind, IAutoMovieAffordance, IAutoMovieCompilerEnvironment, IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentLightSet, IAutoMovieFilmView,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { filmFinding } from "../diagnostics/filmFinding";

export function flameFindings(
  cues: NonNullable<IBinding["shot"]["flames"]>,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  lighting: IAutoMovieFilmView["lighting"],
  duration: number,
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] {
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const ids: Set<string> = new Set();
  const lights: Set<string> = new Set();
  for (const [i, cue] of cues.entries()) {
    const before: number = errors.length;
    const { id, node, emitter, light, seed, size, emission, on } = cue;
    function fault(path: string[], value: unknown, expected: string, reason: string): void {
      errors.push(filmFinding("film.flame", "presentation", ["flames", i, ...path], value, expected, reason,
        "Correct this cue on the selected placement and light set."));
    }
    if (ids.has(id)) fault(["id"], id, "A unique shot-local cue id", "Another flame uses this id.");
    ids.add(id);
    const selected: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter((draw): boolean => draw.placement === node);
    if (selected.length !== 1) fault(["node"], node, "One placed model", "Unknown or ambiguous placement.");
    else {
      const sites: IAutoMovieAffordance[] = (selected[0]!.model.affordances ?? []).filter((site): boolean => site.id === emitter);
      if (sites.length !== 1 || sites[0]!.rides !== undefined)
        fault(["emitter"], emitter, "One fixed affordance", "Missing, ambiguous or articulated emitter.");
    }
    if (!(Number.isSafeInteger(seed) && seed >= 0))
      fault(["seed"], seed, "A nonnegative safe integer", "Invalid flame seed.");
    function positive(field: string, value: number): void {
      if (!(value > 0 && Number.isFinite(value)))
        fault(["size", field], value, "A positive finite value", "Invalid flame size.");
    }
    if (size.kind === "open") {
      positive("heatRelease", size.heatRelease);
      // IAutoMovieFlameCue.ISizeOpen declares the fuel-bed minimum in metres.
      if (!(size.diameter >= 0.04 && Number.isFinite(size.diameter)))
        fault(["size", "diameter"], size.diameter, "A finite diameter of at least 0.04 metres", "Invalid fuel bed.");
    } else {
      if (size.kind === "small") positive("height", size.height);
      positive("radius", size.radius);
    }
    if (on && !(on.start >= 0 && on.start < on.end && on.end <= duration))
      fault(["on"], on, "A nonempty interval inside the shot", "Invalid burning interval.");
    if (light !== undefined) {
      const binding: IAutoMovieEnvironmentLightSet.IPractical | null | undefined =
        lighting?.lights.find((item): boolean => item.light.id === light)?.practical;
      if (binding?.entryId !== node || binding.affordanceId !== emitter)
        fault(["light"], light, "A selected practical at this emitter", "Missing or mismatched practical light.");
      if (lights.has(light))
        fault(["light"], light, "One cue per practical light", "Another flame uses this light.");
      lights.add(light);
    }
    if ((light === undefined) === (emission === undefined))
      fault(["emission"], emission ?? null, "Either emission or a practical light", "The flame needs one emission source.");
    if (emission) {
      const { color, luminance } = emission;
      if (!(luminance > 0 && Number.isFinite(luminance)))
        fault(["emission", "luminance"], luminance, "Positive finite luminance in cd/m²", "Invalid surface luminance.");
      if (![color.r, color.g, color.b].every((value: number): boolean => value >= 0 && value <= 1) ||
        (color.hex !== null && color.hex.toLowerCase() !== AutoMovieGeometryMath.linearColorToSrgbHex(color).toLowerCase()))
        fault(["emission", "color"], color, "Linear RGB in the unit interval with a matching optional label",
          "Invalid emission color.");
    }
    if (before !== errors.length) continue;
    // Babylon.js e6adb612872d packages/dev/loaders/src/FBX/fbxFileLoader.pure.ts:3576–3590
    // and test/unit/FBX/loaderBehavior.test.ts:385–403 distinguish timed keys
    // from the rest light and its list of animatable properties.
    errors.push(filmFinding("film.flame", "service", ["flames", i], id, "A supported time-dependent flame",
      light === undefined ? "Seeded flame geometry and flicker are unavailable." :
        "The selected practical has no evaluated intensity track for this flame.",
      "Use a resolved practical light or material track without a flame cue."));
  }
  return errors;
}
