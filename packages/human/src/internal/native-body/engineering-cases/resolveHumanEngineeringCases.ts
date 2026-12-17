
import type { IAutoMovieHumanF1Engineering } from "../f1-contracts/IAutoMovieHumanF1Engineering";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { IHumanEngineeringParams } from "./IHumanEngineeringParams";

/**
 * Resolve tape-driven survey falsifiers and direct-field perturbation cases
 * against an injectable statistical/engineering parameter structure.
 *
 * Scientific and mathematical basis:
 * - Survey endpoint drivers scale baseline girths by `1 ± z * cv_site`, with
 *   conditional bust residual factor `sqrt(1 - rho^2)` (`Source` ANSUR II /
 *   ANSUR 1988 mixed-protocol survey statistics, provisional `P`).
 * - Conditional limb site scales follow standardized linear regression
 *   `k_i = 1 + cv_i * sum_j(beta_{i,j} * (r_j - 1) / cv_j)`, refusing any
 *   non-positive scale factor (`Derived` linear regression structure with
 *   `Source` / `ESTIMATE` parameters).
 * - Support, projection, isotropic tissue, tagged anisotropic, and limb-length
 *   sweeps perturb `base` cleanly without embedding single-specimen constants.
 */
export function resolveHumanEngineeringCases(
  base: IAutoMovieHumanF1NativeLaw.IFields,
  baseline: IAutoMovieHumanF1Engineering.IReading | null,
  measure: (
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ) => IAutoMovieHumanF1Engineering.IReading,
  tolerance: number,
  params: IHumanEngineeringParams,
): IAutoMovieHumanF1Engineering.IResolvedCase[] {
  if (!(tolerance > 0))
    throw new Error("source tape tolerance must be positive");
  if (
    !(params.quantileZ > 0) ||
    params.bustConditionalRho < 0 ||
    params.bustConditionalRho >= 1
  )
    throw new Error(
      "engineering params require valid quantileZ and rho in [0, 1)",
    );
  for (const cv of params.predictorCvs)
    if (!(cv > 0))
      throw new Error("engineering params require positive predictor CVs");

  const out: IAutoMovieHumanF1Engineering.IResolvedCase[] = [];
  function direct(
    id: string,
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    mode: IAutoMovieHumanF1Engineering.IResolvedCase["rawDrivers"]["mode"],
  ): void {
    out.push({
      id,
      fields,
      rawDrivers: {
        mode,
        ratios: { ...ONE },
        hipJointCentreBreadth: fields.hipJointCentreBreadth,
      },
      resolution: {
        status: "resolved",
        target: null,
        actual: null,
        residual: null,
        reason: null,
      },
      girthResiduals: null,
      qualification: [...params.qualifications],
    });
  }
  direct(params.baselineCaseId, copyFields(base), params.baselineMode);

  const conditionalFactor: number = Math.sqrt(
    1 - params.bustConditionalRho * params.bustConditionalRho,
  );
  for (const [id, sign, mode] of [
    ["bust5", -1, "bust-only"],
    ["bust95", 1, "bust-only"],
    ["allsite5", -1, "all-site"],
    ["allsite95", 1, "all-site"],
  ] as const) {
    const ratios: IAutoMovieHumanF1Engineering.IRatios = { ...ONE };
    if (mode === "bust-only")
      ratios.bust =
        1 + sign * params.quantileZ * params.siteCv.bust * conditionalFactor;
    else {
      ratios.hip = 1 + sign * params.quantileZ * params.siteCv.hip;
      ratios.omphalion = 1 + sign * params.quantileZ * params.siteCv.omphalion;
      ratios.underbust = 1 + sign * params.quantileZ * params.siteCv.underbust;
      ratios.bust = 1 + sign * params.quantileZ * params.siteCv.bust;
      ratios.neck = 1 + sign * params.quantileZ * params.siteCv.neck;
    }
    const fields: IAutoMovieHumanF1NativeLaw.IFields = fieldsAt(
      base,
      ratios,
      mode,
      params,
    );
    const target: number | null =
      baseline === null ? null : baseline.girths.bust * ratios.bust;
    const item: IAutoMovieHumanF1Engineering.IResolvedCase = {
      id,
      fields,
      rawDrivers: {
        mode,
        ratios,
        hipJointCentreBreadth: fields.hipJointCentreBreadth,
      },
      resolution: {
        status: "unavailable",
        target,
        actual: null,
        residual: null,
        reason: "not evaluated",
      },
      girthResiduals: null,
      qualification: [
        ...params.qualifications,
        "Published source statistics/rounded conditional coefficients follow the existing ANSUR engineering record; protocol substitutions stay provisional.",
      ],
    };
    if (baseline === null || target === null) {
      item.resolution.reason =
        "source tape unavailable; no tape target or inverse is fabricated";
      out.push(item);
      continue;
    }
    try {
      const missing: string =
        "bust girth target is unresolved: the breast mound has no single representation yet (trunk tape hull, reliefs and cap), so no projection is solved and the breast stays baseline";
      const got: IAutoMovieHumanF1Engineering.IReading = measure(fields);
      const residuals: IAutoMovieHumanF1Engineering.IRatios =
        Object.fromEntries(
          KEYS.map(
            (
              key: keyof IAutoMovieHumanF1Engineering.IRatios,
            ): [keyof IAutoMovieHumanF1Engineering.IRatios, number] => [
              key,
              got.girths[key] - baseline.girths[key] * ratios[key],
            ],
          ),
        ) as IAutoMovieHumanF1Engineering.IRatios;
      item.girthResiduals = residuals;
      item.qualification.push(missing);
      if (mode === "bust-only")
        item.resolution = {
          status: "unavailable",
          target,
          actual: got.girths.bust,
          residual: got.girths.bust - target,
          reason: missing,
        };
      else {
        const unmet: string[] = KEYS.filter(
          (key: keyof IAutoMovieHumanF1Engineering.IRatios): boolean =>
            key !== "bust" && Math.abs(residuals[key]) > tolerance,
        );
        item.resolution = {
          status: "infeasible",
          target,
          actual: got.girths.bust,
          residual: got.girths.bust - target,
          reason:
            "unmet check: bust tape; " +
            missing +
            (unmet.length === 0
              ? ""
              : "; also unmet with no caliper changed to compensate: " +
                unmet.join(", ")),
        };
      }
    } catch (error: unknown) {
      item.resolution = {
        status: "unavailable",
        target,
        actual: null,
        residual: null,
        reason: error instanceof Error ? error.message : String(error),
      };
    }
    out.push(item);
  }

  for (const delta of params.supportBreadthDeltasMm) {
    const breadth: number =
      Math.round((base.hipJointCentreBreadth + delta) * 100) / 100;
    if (!(breadth > 0))
      throw new Error("support sweep hip breadth must be positive");
    direct(
      "support-" + breadth,
      { ...copyFields(base), hipJointCentreBreadth: breadth },
      "support",
    );
  }
  for (const k of params.tissueScaleRatios) {
    if (!(k > 0)) throw new Error("tissue sweep scale ratio must be positive");
    direct(
      "projection-" + k,
      { ...copyFields(base), breastProjection: base.breastProjection * k },
      "full-field",
    );
    const f: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
    for (const key of Object.keys(
      f.wall,
    ) as (keyof IAutoMovieHumanF1NativeLaw.IFields["wall"])[])
      if (key !== "headSkin") f.wall[key] = scaleSize(f.wall[key], k);
    for (const key of Object.keys(
      f.roots,
    ) as (keyof IAutoMovieHumanF1NativeLaw.IFields["roots"])[])
      if (key !== "nose") f.roots[key] = scaleSize(f.roots[key], k);
    direct("tissue-" + k, f, "full-field");
  }
  for (const sign of [-1, 1] as const) {
    const f: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
    let address: number = 0;
    for (const group of [f.wall, f.roots, f.arm, f.leg, f.extremities])
      for (const key of Object.keys(group)) {
        const record: Record<string, IAutoMovieHumanF1NativeLaw.ISize> =
          group as Record<string, IAutoMovieHumanF1NativeLaw.ISize>;
        const size: IAutoMovieHumanF1NativeLaw.ISize = record[key]!;
        const delta: number =
          sign *
          (params.taggedPerturbation.baseDelta +
            (params.taggedPerturbation.spreadDelta * address++) /
              params.taggedPerturbation.siteDivisor);
        record[key] = {
          depth: size.depth * (1 + delta),
          breadth: size.breadth * (1 - delta),
        };
      }
    f.hipJointCentreBreadth =
      base.hipJointCentreBreadth +
      sign * params.taggedPerturbation.hipBreadthShiftMm;
    direct("tagged-fields-" + (sign > 0 ? "plus" : "minus"), f, "full-field");
  }
  for (const [id, fields] of buildLengthCases(base, params.lengthScaleRatios))
    direct(id, fields, "full-field");
  return out;
}

const ONE: IAutoMovieHumanF1Engineering.IRatios = {
  hip: 1,
  omphalion: 1,
  underbust: 1,
  bust: 1,
  neck: 1,
};

const KEYS: readonly (keyof IAutoMovieHumanF1Engineering.IRatios)[] = [
  "hip",
  "omphalion",
  "underbust",
  "bust",
  "neck",
];

const LIMB_LENGTHS: readonly (
  | "upperArm"
  | "forearm"
  | "thigh"
  | "shank"
  | "handLength"
  | "handBreadth"
  | "footLength"
  | "footBreadth"
)[] = [
  "upperArm",
  "forearm",
  "thigh",
  "shank",
  "handLength",
  "handBreadth",
  "footLength",
  "footBreadth",
];

function scaleSize(
  size: IAutoMovieHumanF1NativeLaw.ISize,
  k: number,
): IAutoMovieHumanF1NativeLaw.ISize {
  return { depth: size.depth * k, breadth: size.breadth * k };
}

function copyFields(
  f: IAutoMovieHumanF1NativeLaw.IFields,
): IAutoMovieHumanF1NativeLaw.IFields {
  return {
    ...f,
    wall: { ...f.wall },
    roots: { ...f.roots },
    arm: { ...f.arm },
    leg: { ...f.leg },
    extremities: { ...f.extremities },
    lengths: {
      ...f.lengths,
      phalanges: Object.fromEntries(
        Object.entries(f.lengths.phalanges).map(
          ([digit, bones]): [string, [number, number, number]] => [
            digit,
            [...bones],
          ],
        ),
      ),
    },
  };
}

function buildLengthCases(
  base: IAutoMovieHumanF1NativeLaw.IFields,
  ratios: readonly number[],
): [string, IAutoMovieHumanF1NativeLaw.IFields][] {
  const out: [string, IAutoMovieHumanF1NativeLaw.IFields][] = [];
  for (const k of ratios) {
    if (!(k > 0)) throw new Error("length sweep scale ratio must be positive");
    for (const key of LIMB_LENGTHS) {
      const f: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
      f.lengths[key] = base.lengths[key] * k;
      out.push(["length-" + key + "-" + k, f]);
    }
    const fingers: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
    for (const bones of Object.values(fingers.lengths.phalanges))
      for (let b: number = 0; b < 3; ++b) bones[b] = bones[b]! * k;
    out.push(["length-phalanges-" + k, fingers]);
    const all: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
    for (const key of LIMB_LENGTHS)
      if (key !== "handBreadth" && key !== "footBreadth")
        all.lengths[key] = base.lengths[key] * k;
    for (const bones of Object.values(all.lengths.phalanges))
      for (let b: number = 0; b < 3; ++b) bones[b] = bones[b]! * k;
    out.push(["length-limbs-" + k, all]);
  }
  return out;
}

function fieldsAt(
  base: IAutoMovieHumanF1NativeLaw.IFields,
  r: IAutoMovieHumanF1Engineering.IRatios,
  mode: "bust-only" | "all-site",
  params: IHumanEngineeringParams,
): IAutoMovieHumanF1NativeLaw.IFields {
  const f: IAutoMovieHumanF1NativeLaw.IFields = copyFields(base);
  if (mode === "all-site") {
    f.wall.hipSkin = scaleSize(base.wall.hipSkin, r.hip);
    f.wall.omphalionWall = scaleSize(base.wall.omphalionWall, r.omphalion);
    f.wall.underbustWall = scaleSize(base.wall.underbustWall, r.underbust);
    f.wall.bustWall = scaleSize(base.wall.bustWall, r.bust);
    f.wall.neckSkin = scaleSize(base.wall.neckSkin, r.neck);
    f.roots.breast = scaleSize(base.roots.breast, r.underbust);
  }
  for (const row of params.limbResponses) {
    const k: number =
      1 +
      row.cv *
        row.beta.reduce(
          (sum: number, beta: number, j: number): number =>
            sum + (beta * (r[KEYS[j]!] - 1)) / params.predictorCvs[j]!,
          0,
        );
    if (k <= 0)
      throw new Error(
        "conditional source response is nonpositive: " + row.name,
      );
    if (row.name === "rootLeg") f.roots.leg = scaleSize(base.roots.leg, k);
    else if (row.name === "knee" || row.name === "calf")
      f.leg[row.name] = scaleSize(base.leg[row.name], k);
    else f.arm[row.name] = scaleSize(base.arm[row.name], k);
  }
  f.roots.arm = scaleSize(
    base.roots.arm,
    f.arm.upperArm.depth / base.arm.upperArm.depth,
  );
  const wrist: number = f.arm.wrist.depth / base.arm.wrist.depth;
  f.extremities.hand = {
    ...base.extremities.hand,
    depth: base.extremities.hand.depth * wrist,
  };
  f.extremities.finger = {
    ...base.extremities.finger,
    depth: base.extremities.finger.depth * wrist,
  };
  return f;
}
