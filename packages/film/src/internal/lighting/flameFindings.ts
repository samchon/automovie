import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieAffordance,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { filmFinding } from "../diagnostics/filmFinding";
import { flameAir } from "./flameAir";
import { flameHeight } from "./flameHeight";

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
    const selected: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter(
      (draw): boolean => draw.placement === node,
    );
    if (selected.length !== 1)
      fault(["node"], node, "One placed model", "Unknown or ambiguous placement.");
    else {
      const sites: IAutoMovieAffordance[] = (selected[0]!.model.affordances ?? []).filter(
        (site): boolean => site.id === emitter,
      );
      if (sites.length !== 1 || sites[0]!.rides !== undefined)
        fault(["emitter"], emitter, "One fixed affordance", "Missing, ambiguous or articulated emitter.");
    }
    if (!Number.isSafeInteger(seed) || seed < 0)
      fault(["seed"], seed, "A nonnegative safe integer", "Invalid flame seed.");
    function positive(field: string, value: number): void {
      if (value <= 0)
        fault(["size", field], value, "A positive finite value", "Invalid flame size.");
    }
    const { gravity } = flameAir(cue);
    if (!(gravity >
      0))
      fault(["gravity"], cue.gravity, "An acceleration above zero", "Hot gas has no direction to rise in.");
    if (size.kind === "open") {
      positive("heatRelease", size.heatRelease);
      // IAutoMovieFlameCue.ISizeOpen declares the fuel-bed minimum in metres.
      if (size.diameter < 0.04)
        fault(["size", "diameter"], size.diameter, "A finite diameter of at least 0.04 metres", "Invalid fuel bed.");
      else if (
        gravity > 0 &&
        size.heatRelease > 0 &&
        flameHeight(size.heatRelease, size.diameter, gravity) <= 0
      )
        fault(["size", "heatRelease"], size.heatRelease, "Enough heat for a flame of one piece over this bed",
          "The fire is a glowing bed without a flame.");
    } else {
      if (size.kind === "small") positive("height", size.height);
      positive("radius", size.radius);
    }
    if (on && (on.start < 0 || on.start >= on.end || on.end > duration))
      fault(["on"], on, "A nonempty interval inside the shot", "Invalid burning interval.");
    if (light !== undefined) {
      const source: IAutoMovieEnvironmentLightSet.IEmitter | undefined =
        lighting?.lights.find((item): boolean => item.light.id === light);
      const binding: IAutoMovieEnvironmentLightSet.IPractical | null | undefined = source?.practical;
      if (binding?.entryId !== node || binding.affordanceId !== emitter)
        fault(["light"], light, "A selected practical at this emitter", "Missing or mismatched practical light.");
      else if (source!.light.type !== "point" && source!.light.type !== "spot")
        fault(["light"], light, "A point or spot light, whose intensity is in candela",
          "The luminance of the flame cannot be read from this kind of light.");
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
  }
  return errors;
}
