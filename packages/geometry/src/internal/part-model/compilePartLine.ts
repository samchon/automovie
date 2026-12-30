import type {
  IAutoMovieCompiledModel,
  IAutoMovieMaterial,
  IAutoMovieModelLine,
  IAutoMoviePartLine,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { lineForm } from "../model-lines/lineForm";
import { measureLine } from "../model-lines/measureLine";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { isCordMatter } from "../model-runtime/isCordMatter";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { distance, length as norm, normalize } from "../vectors/vector3";
import type { IPartLineSpec } from "./IPartLineSpec";
import { partLook } from "./partLook";

/**
 * Validate and compile one assembly line declaration into its rest-pose drawn form,
 * appearance, optional mass allocation basis, and subtree span specification.
 */
export function compilePartLine(
  lineName: string,
  partId: string,
  line: IAutoMoviePartLine,
  resolvePlace: (
    place: IAutoMoviePartLine.IPlace,
    placePath: readonly (string | number)[],
  ) => IPartLineSpec.IAnchor | null,
  localLinkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly spec: IPartLineSpec;
  readonly form: IModelForm;
  readonly material: IAutoMovieMaterial | null;
  readonly unstated: readonly ("color" | "roughness")[];
  readonly share?: number;
  readonly density?: number;
} | null {
  const tell = (
    kind: "range" | "reference" | "unsupported",
    field: string,
    reason: string,
  ): void => {
    issues.tell("model.line", kind, [...path, field], reason, lineName);
  };

  let radius: number | null = line.radius ?? null;
  const section: IAutoMovieModelLine.ISection | null = line.section ?? null;
  let length: number | undefined = line.length;
  let density: number | undefined = line.density;
  let share: number | undefined = line.share;
  let matter: IAutoMovieModelLine.IMatter | null = line.matter ?? null;
  let deviation: number | undefined = line.deviation;

  if (radius !== null && section !== null) {
    tell("unsupported", "radius", `Line "${lineName}" needs a radius or a section.`);
    radius = null;
  }
  if (radius === null && section === null) {
    issues.tell(
      "model.line",
      "range",
      path,
      `Line "${lineName}" needs a radius or a section.`,
      lineName,
    );
    return null;
  }
  if (
    (radius !== null && !(radius > 0 && radius !== Infinity)) ||
    (section !== null &&
      !(
        section.width > 0 &&
        section.width !== Infinity &&
        section.thickness > 0 &&
        section.thickness !== Infinity &&
        norm(section.across) > 0 &&
        norm(section.across) !== Infinity
      ))
  ) {
    issues.tell(
      "model.line",
      "range",
      path,
      `Invalid line dimensions on "${lineName}".`,
      lineName,
    );
    return null;
  }
  if (length !== undefined && !(length >= 0 && length !== Infinity)) {
    tell("range", "length", `Invalid line length on "${lineName}".`);
    length = undefined;
  }
  if (density !== undefined && !(density > 0 && density !== Infinity)) {
    tell("range", "density", `Invalid line density on "${lineName}".`);
    density = undefined;
  }
  if (share !== undefined && !(share >= 0 && share !== Infinity)) {
    tell("range", "share", `Invalid line mass share on "${lineName}".`);
    share = undefined;
  }
  if (matter !== null && !isCordMatter(matter)) {
    tell(
      "range",
      "matter",
      `The matter of line "${lineName}" needs a stretch above 0 and no other value below it.`,
    );
    matter = null;
  }
  if (
    deviation !== undefined &&
    (!(deviation > 0 && deviation !== Infinity) ||
      matter === null ||
      length === undefined)
  ) {
    tell(
      "range",
      "deviation",
      `The deviation of line "${lineName}" needs a value above 0, and the matter and the length of the line.`,
    );
    deviation = undefined;
  }

  const from: IPartLineSpec.IAnchor | null = resolvePlace(line.from, [
    ...path,
    "from",
  ]);
  const to: IPartLineSpec.IAnchor | null = resolvePlace(line.to, [...path, "to"]);
  if (from === null || to === null) return null;

  const through: IPartLineSpec.IPass[] = [];
  for (const [i, pass] of (line.through ?? []).entries()) {
    const passPath: readonly (string | number)[] = [...path, "through", i];
    const at: IPartLineSpec.IAnchor | null = resolvePlace(pass.at, [
      ...passPath,
      "at",
    ]);
    if (at === null) return null;
    let round: IPartLineSpec.IPass["round"] = null;
    if (pass.round !== undefined) {
      if (!(pass.round.radius > 0 && pass.round.radius !== Infinity)) {
        issues.tell(
          "model.line",
          "range",
          [...passPath, "round", "radius"],
          `Invalid round support radius on line "${lineName}".`,
          pass.round.radius,
        );
        return null;
      }
      if (
        pass.round.clearance !== undefined &&
        !(pass.round.clearance >= 0 && pass.round.clearance !== Infinity)
      ) {
        issues.tell(
          "model.line",
          "range",
          [...passPath, "round", "clearance"],
          `Invalid round support clearance on line "${lineName}".`,
          pass.round.clearance,
        );
        return null;
      }
      const axisVec: IAutoMovieVector3 | null =
        pass.round.axis !== undefined ? normalizeOrNull(pass.round.axis) : null;
      if (pass.round.axis !== undefined && axisVec === null) {
        issues.tell(
          "model.line",
          "range",
          [...passPath, "round", "axis"],
          `Round support axis on line "${lineName}" must be nonzero.`,
          lineName,
        );
        return null;
      }
      const sideVec: IAutoMovieVector3 | null =
        pass.round.side !== undefined ? normalizeOrNull(pass.round.side) : null;
      if (pass.round.side !== undefined && sideVec === null) {
        issues.tell(
          "model.line",
          "range",
          [...passPath, "round", "side"],
          `Round support side on line "${lineName}" must be nonzero.`,
          lineName,
        );
        return null;
      }
      let drive: IAutoMovieModelLine.IDrive | undefined;
      if (pass.round.drive !== undefined) {
        const rawDrive: IAutoMovieModelLine.IDrive = pass.round.drive;
        if (!(rawDrive.friction >= 0 && rawDrive.friction !== Infinity)) {
          issues.tell(
            "model.line",
            "range",
            [...passPath, "round", "drive", "friction"],
            `Invalid round support drive friction on line "${lineName}".`,
            rawDrive.friction,
          );
          return null;
        }
        if (
          rawDrive.sliding !== undefined &&
          !(rawDrive.sliding >= 0 && rawDrive.sliding <= rawDrive.friction)
        ) {
          issues.tell(
            "model.line",
            "range",
            [...passPath, "round", "drive", "sliding"],
            `Invalid round support sliding friction on line "${lineName}".`,
            rawDrive.sliding,
          );
          return null;
        }
        drive = {
          friction: rawDrive.friction,
          ...(rawDrive.sliding !== undefined
            ? { sliding: rawDrive.sliding }
            : {}),
        };
      }
      round = {
        radius: pass.round.radius,
        ...(pass.round.clearance !== undefined
          ? { clearance: pass.round.clearance }
          : {}),
        axis: axisVec,
        side: sideVec,
        ...(drive !== undefined ? { drive } : {}),
      };
    }
    through.push({ at, round });
  }

  const normalizedSection: IAutoMovieModelLine.ISection | null =
    section !== null ? { ...section, across: normalize(section.across) } : null;

  const restAnchor = (
    anchor: IPartLineSpec.IAnchor,
  ): { readonly frame: IAutoMovieTransform; readonly point: IAutoMovieVector3 } => {
    const linkRest: IAutoMovieTransform =
      localLinkFrames.get(anchor.link) ?? identity();
    const portRest: IAutoMovieTransform = compose(linkRest, anchor.portFrame);
    const point: IAutoMovieVector3 = anchor.offset
      ? preparePoint({
          position: portRest.translation,
          rotation: portRest.rotation,
        })({
          x: anchor.offset[0],
          y: anchor.offset[1],
          z: anchor.offset[2],
        })
      : portRest.translation;
    return { frame: portRest, point };
  };

  const fromRest = restAnchor(from);
  const toRest = restAnchor(to);
  const checked: boolean = through.some(
    (pass) => pass.round?.clearance !== undefined,
  );
  const restSpec: IAutoMovieCompiledModel.ILine = {
    id: partId,
    radius,
    section:
      normalizedSection !== null
        ? {
            ...normalizedSection,
            across: rotateVector(fromRest.frame.rotation, normalizedSection.across),
          }
        : null,
    length: length ?? null,
    ...(through.length > 0
      ? {
          through: through.map((pass): IAutoMovieCompiledModel.ILinePass => {
            const pRest = restAnchor(pass.at);
            return {
              at: { type: "part", part: null, at: pRest.point },
              round: pass.round
                ? {
                    ...pass.round,
                    axis:
                      pass.round.axis !== null
                        ? rotateVector(pRest.frame.rotation, pass.round.axis)
                        : null,
                    side:
                      pass.round.side !== null
                        ? rotateVector(pRest.frame.rotation, pass.round.side)
                        : null,
                  }
                : null,
            };
          }),
        }
      : {}),
    ...(line.hangs !== undefined ? { hangs: line.hangs } : {}),
    matter,
    ...(deviation !== undefined ? { deviation } : {}),
    from: { type: "part", part: null, at: fromRest.point },
    to: { type: "part", part: null, at: toRest.point },
  };

  const resolved = issues.attempt("model.line", path, () =>
    measureLine(
      restSpec,
      () => undefined,
      () => undefined,
      true,
      checked ? path : undefined,
    ),
  );
  if (!resolved) return null;

  const reach: number = normalizedSection
    ? normalizedSection.thickness / 2
    : radius!;
  if (
    length !== undefined &&
    !matter?.stretch &&
    resolved.span.length > length + reach
  ) {
    issues.warn(
      "model.line",
      "range",
      [...path, "length"],
      `Line "${lineName}" is ${length} m long, and its way at rest ${resolved.span.length} m.`,
      length,
      "State its true length, bring its ends together, or state how its matter stretches.",
    );
  }
  if (resolved.warnings) issues.warnings.push(...resolved.warnings);

  const form: IModelForm | undefined = issues.attempt("model.line", path, () =>
    lineForm(restSpec, resolved),
  );
  if (!form) return null;

  const points = resolved.bars ?? resolved.points;
  let height: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    height += distance(points[i - 1]!, points[i]!);
  const look = partLook(
    {
      shape: normalizedSection
        ? {
            type: "box",
            width: normalizedSection.width,
            height,
            depth: normalizedSection.thickness,
          }
        : { type: "cylinder", height, radius: radius! },
      ...(line.material !== undefined ? { material: line.material } : {}),
      ...(line.color !== undefined ? { color: line.color } : {}),
      ...(line.roughness !== undefined ? { roughness: line.roughness } : {}),
    },
    issues,
    path,
  );

  const spec: IPartLineSpec = {
    partId,
    from,
    to,
    ...(through.length > 0 ? { through } : {}),
    ...(line.hangs !== undefined ? { hangs: line.hangs } : {}),
    radius,
    section: normalizedSection,
    length: length ?? null,
    matter,
    ...(deviation !== undefined ? { deviation } : {}),
    path,
  };
  return {
    spec,
    form,
    material: look.material,
    unstated: look.unstated,
    ...(share !== undefined ? { share } : {}),
    ...(density !== undefined ? { density } : {}),
  };
}

function normalizeOrNull(v: IAutoMovieVector3): IAutoMovieVector3 | null {
  const len: number = norm(v);
  return len > 0 && len !== Infinity ? normalize(v) : null;
}
