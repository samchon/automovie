import type { IHumanEyelidBandConstraint } from "./IHumanEyelidBandConstraint";

const DEFAULT_OFFSETS: Readonly<Record<IHumanEyelidBandConstraint.Kind, number>> = {
  // Inner posterior margin seated on the globe surface.
  shrinkwrap: -0.0002,
  // Outer lid skin non-penetration clearance above the globe.
  keepabove: 0.001,
  // Outer lid thickness ceiling preventing detachment lift-off.
  thickness: 0.0005,
};

/**
 * Evaluate the 3-band semantic eyelid loop constraints (`shrinkwrap`,
 * `keepabove`, `thickness`) against AutoMovie's authoritative corneal-bulge
 * globe radius law (`prepareHumanGlobeRadius`), enforcing outer-shell
 * membership and left/right laterality invariants.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/losses/eyeball_collision.py:34-43,190-345`.
 */
export function evaluateHumanEyelidBands(
  positions: ArrayLike<number>,
  constraint: IHumanEyelidBandConstraint,
): IHumanEyelidBandConstraint.IResult {
  const { side, shell, centre, radius, bands }: IHumanEyelidBandConstraint =
    constraint;
  if (shell !== "sclera_exterior" && shell !== "cornea")
    throw new RangeError(
      `Eyelid band evaluation requires an outer eyeball shell, got "${String(shell)}".`,
    );
  const expectedSign: 1 | -1 = side === "left" ? 1 : -1;
  const [cx, cy, cz] = centre;
  if (Math.sign(cz) !== expectedSign)
    throw new RangeError(
      `Eyelid band globe centre Z (${cz}) violates ${side} laterality.`,
    );

  const reports: IHumanEyelidBandConstraint.IBandReport[] = [];
  let maxPenetration: number = 0;
  let maxLiftOff: number = 0;
  let maxContactDrift: number = 0;

  for (const band of bands) {
    const offset: number = band.offset ?? DEFAULT_OFFSETS[band.kind];
    const count: number = band.vertices.length;
    let sumSq: number = 0;
    let maxMag: number = 0;
    let worstVertex: number = -1;

    for (let i: number = 0; i < count; ++i) {
      const v: number = band.vertices[i]!;
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      if (Math.sign(pz) !== expectedSign)
        throw new RangeError(
          `Eyelid ${band.kind} vertex ${v} (z=${pz}) violates ${side} laterality.`,
        );
      const dx: number = px - cx;
      const dy: number = py - cy;
      const dz: number = pz - cz;
      const r: number = Math.hypot(dx, dy, dz);
      const targetR: number = radius(dx, dy, dz) + offset;
      const raw: number = targetR - r;
      let residual: number;
      if (band.kind === "shrinkwrap") {
        residual = raw;
      } else if (band.kind === "keepabove") {
        // One-sided non-penetration: active only when r < R(theta) + offset.
        residual = raw > 0 ? raw : 0;
      } else {
        // One-sided thickness ceiling: active only when r > R(theta) + offset.
        residual = raw < 0 ? raw : 0;
      }
      const mag: number = Math.abs(residual);
      sumSq += residual * residual;
      if (mag > maxMag) {
        maxMag = mag;
        worstVertex = v;
      }
    }

    const rms: number = count > 0 ? Math.sqrt(sumSq / count) : 0;
    reports.push({
      kind: band.kind,
      count,
      offset,
      rms,
      maxMagnitude: maxMag,
      worstVertex,
    });
    if (band.kind === "keepabove" && maxMag > maxPenetration)
      maxPenetration = maxMag;
    else if (band.kind === "thickness" && maxMag > maxLiftOff)
      maxLiftOff = maxMag;
    else if (band.kind === "shrinkwrap" && maxMag > maxContactDrift)
      maxContactDrift = maxMag;
  }

  return {
    side,
    shell,
    bands: reports,
    maxPenetration,
    maxLiftOff,
    maxContactDrift,
  };
}
