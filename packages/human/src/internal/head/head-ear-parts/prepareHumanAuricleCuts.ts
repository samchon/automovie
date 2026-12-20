import { AutoMovieGeometryMath, AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieHumanHeadEarFrame } from "@automovie/interface";

/**
 * One closed sheet in the sagittal plane. A polar ray from the bowl centre
 * crosses the outer ellipse once. The radial coordinate may turn back over
 * the rim. All distances are in calibration millimetres.
 */
export function prepareHumanAuricleCuts(
  f: IAutoMovieHumanHeadEarFrame.IFrame,
  major: number,
) {
  const {
    conchaBreadth, helixWidth, antihelixWidth, scaphaWidth,
  } = f;
  // All longitudinal marks share the same projection as sa-sba. Keeping
  // their spatial lengths in this plane would crowd the superior fork.
  const projection = 2 * major / f.length;
  const conchaLength = f.conchaLength * projection;
  const lobuleLength = f.lobuleLength * projection;
  // Geometric estimate: c lies on the anterior ellipse at the attachment
  // height. Cho's c-j reaches the posterior support, not the full diameter.
  const c = 1 - f.attachmentDrop * projection / major;
  const attachment = Math.sqrt(1 - c * c);
  const minor = f.breadth / (1 + attachment);
  const half = antihelixWidth / 2;
  // The notch fixes the lower end of g-h. At the transverse centre the
  // aperture, antihelix, scapha and helix exactly fill the posterior span.
  const u = lobuleLength + conchaLength / 2 - major;
  const v = minor * Math.sqrt(1 - (u / major) ** 2) -
    conchaBreadth / 2 - helixWidth - scaphaWidth - antihelixWidth;
  const constant = (u / major) ** 2 + (v / minor) ** 2 - 1;
  if (!(constant < 0))
    throw new Error("The conchal centre must lie inside the pinna");
  const anterior = -minor * attachment - v;
  const start = Math.atan2(anterior, c * major - u);
  const end = Math.atan2(
    minor * Math.sqrt(1 - (1 - lobuleLength / major) ** 2) - v,
    -conchaLength / 2,
  );
  // Construction estimate: fork at the midpoint of the upper half of g-h
  // on the conchal ellipse. Both crura leave the same continuous crest.
  const fork = Math.atan2(Math.sqrt(3) * conchaBreadth, conchaLength);
  // Estimate the rise by bisecting the exterior angle of the fold.
  // Da Silva Freitas et al., mean scaphaconchal angle, degrees.
  const rise = half * Math.tan((Math.PI - 106.7 * Math.PI / 180) / 2);
  const ramp = AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

  function at(phase: number) {
    const x = Math.cos(phase);
    const y = Math.sin(phase);
    const angle = Math.atan2(y, x);
    const a = (x / major) ** 2 + (y / minor) ** 2;
    const b = x * u / (major * major) + y * v / (minor * minor);
    const outer = (Math.sqrt(b * b - a * constant) - b) / a;
    const bowl = 1 / Math.hypot(2 * x / conchaLength, 2 * y / conchaBreadth);
    const roll = Math.min(helixWidth / 2, (outer - bowl) / 2);
    if (!(roll > 0))
      throw new Error("The conchal opening crosses the auricle's rim");
    const crest = outer - roll;
    const active = ramp((angle - start) * outer / helixWidth) *
      ramp((end - angle) * outer / helixWidth);
    const main = Math.max(outer - helixWidth - scaphaWidth - half, bowl + half);
    const distance = (fork - angle) * bowl;
    const branch = main +
      (bowl + half -
      main) * ramp(distance / antihelixWidth);
    const split = ramp(distance / half);
    function height(radius: number): number {
      const wall = f.conchaDepth * (1 - bump(radius / bowl));
      // The complement product stays C2 and does not double the fork's rise.
      const stem = bump((radius - main) / half);
      const crus = split * bump((radius - branch) / half);
      return wall + active * (
        roll * bump((radius - crest) / roll) + rise * (stem + (1 - stem) * crus)
      );
    }
    return { x, y, outer, bowl, roll, crest, height };
  }
  return { major, minor, u, v, anterior, at, ramp };
}

/** Compact C2 support with a unit central height. */
function bump(t: number): number {
  return AutoMovieGeometryMath.pow(Math.max(0, 1 - t * t), 3);
}
