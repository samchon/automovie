import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** Transfer from a planted toe to the moving toe, ending on the flat sole. */
export function prepareForefoot(
  rear: ILeg, lead: ILeg, toe: Vector, landing: Frame,
  start: number, raised: number, leave: number, touch: number, settle: number, offset: Vector, lift: number,
) {
  const { rotation } = landing;
  // FK of a level, planted foot need not recreate the authored
  // quaternion bit for bit. Test the relative rotation's sine term.
  const roundoff = 128 * Number.EPSILON;
  if (V.length(Q.multiply(Q.inverse(rotation), rear.frame.rotation)) > roundoff ||
      Math.abs(rotation.x) + Math.abs(rotation.z) > roundoff) return;
  const forward = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  const lateral = Q.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  const other = V.subtract(lead.frame.position, lead.hip);
  const distance = (frame: Frame) => V.dot(
    V.subtract(other, V.subtract(frame.position, rear.hip)),
    forward,
  );
  const spread = distance(rear.frame), final = distance(landing);
  const ratio = spread / (rear.reach + lead.reach);
  if (!(start < raised && raised <= leave && leave < touch && touch < settle && ratio > 0 && ratio < 1 &&
      final > 0 && toe.z > 0 && toe.y < 0)) return;
  // Match the opening split angle of the extended legs. Keep the toe
  // forward of the ankle, as in prepareStepSwing's toe-radius bound.
  const angle = Math.min(Math.asin(ratio), Math.atan2(toe.z, -toe.y));
  const turn = Q.prepareAxisAngle(lateral);
  const flat = Q.rotateVector(rotation, toe);
  // Only sagittal travel is free. Bound both projected radii and
  // certify that the circles intersect transversally for the whole
  // swing. Translation is monotone and the pivot stays toe-down.
  const first = V.subtract(rear.frame.position, rear.hip);
  const travel = V.subtract(landing.position, rear.frame.position);
  if (Math.abs(V.dot(travel, lateral)) + Math.abs(travel.y) > roundoff) return;
  const mid = V.add(
    offset,
    V.scale(V.add(rear.frame.position, lead.frame.position), 0.5),
  );
  const da = V.dot(V.subtract(mid, first), lateral);
  const db = V.dot(V.subtract(mid, other), lateral);
  const r2 = rear.reach * rear.reach - da * da;
  const s2 = lead.reach * lead.reach - db * db;
  const r = Math.sqrt(r2), s = Math.sqrt(s2);
  // A straight knee leaves the twist plane singular. Share the spare
  // dorsiflexion at landing between the two links, and use half of the
  // additional heel pitch to fold the knee as the leg swings.
  const allowance = Rom.ANKLE_DORSIFLEXION.unloaded * Q.DEG2RAD -
    Math.asin(final / (r + s));
  if (!(allowance > 0)) return;
  const fold = Math.max(allowance, angle / 2);
  const loss = 2 * (1 - Math.cos(fold));
  const ra = rear.thigh * rear.shin;
  const rb = lead.thigh * lead.shin;
  const minR = Math.sqrt(r2 - ra * loss - 2 * rear.reach * lift), minS = Math.sqrt(s2 - rb * loss);
  const advance = toe.z * (1 - Math.cos(angle)) - toe.y * Math.sin(angle);
  const rise = toe.z * Math.sin(angle) + toe.y * (1 - Math.cos(angle));
  if (!(Math.min(spread, final) - advance > Math.max(r - minS, s - minR) + roundoff &&
      Math.hypot(Math.max(spread, final), lift + rise + Math.abs(first.y - other.y)) + roundoff < minR + minS)) return;
  const { share, rate } = Sampling.prepareMinimumJerk();
  return function apply(
    second: number,
    foot: ISample,
    support: ISample,
    position: Vector,
    velocity: Vector,
  ) {
    const load = Math.min(1, (second - start) / (raised - start));
    const release = Math.min(
      1,
      Math.max(0, (second - leave) / (touch - leave)),
    );
    const weight = share(load) - share(release);
    const speed = rate(load) / (raised -
      start) -
      rate(release) / (touch -
      leave);
    // Share the vertical swing between the leg and the pelvis. Keeping
    // the trailing knee extended would drive the pelvis beyond its
    // landing and pull it back as the heel drops. Separate the actual
    // swing lift from the rotation of the planted toe.
    // Keep the knee straight near the floor so ankle dorsiflexion stays
    // inside the unloaded band, and take the full swing lift at the apex.
    const height = foot.frame.position.y - rear.frame.position.y;
    const fraction = lift > 0 ? height / lift : 0;
    const shortening = height * fraction;
    const rateOfShortening = 2 * fraction * foot.velocity.y;
    if (second < touch) {
      const pitch = angle * weight;
      const pivot = turn(pitch / Q.DEG2RAD);
      const offset = Q.rotateVector(pivot, flat);
      foot.frame = { position: V.add(foot.frame.position, V.subtract(flat, offset)),
        rotation: Q.multiply(pivot, rotation) };
      foot.velocity =
        V.addScaled(foot.velocity, V.cross(lateral, offset), -angle * speed);
    }
    // Intersect the two hip reach spheres in the sagittal plane of
    // the ankle midpoint. Changing the heel height shifts this upper
    // intersection forward. Keeping the pelvis centred in Z instead
    // would fold the trailing knee past its unloaded ankle allowance.
    // IK-Geo a3a1675e1f01, subproblem 3, circle against a sphere.
    const a = V.subtract(foot.frame.position, rear.hip);
    const b = V.subtract(support.frame.position, lead.hip);
    const z = V.dot(V.subtract(b, a), forward);
    const y = b.y - a.y;
    const d2 = y * y + z * z;
    const bend = allowance + weight * (fold - allowance);
    const shorten = 2 * (1 - Math.cos(bend));
    const change = -Math.sin(bend) * speed * (fold - allowance);
    const radius = r2 -
      ra * shorten -
      shortening * (2 * rear.reach -
      shortening);
    const along = (d2 + radius - (s2 - rb * shorten)) / (2 * d2);
    const above = Math.sqrt(radius / d2 - along * along);
    const az = along * z - above * y, ay = along * y + above * z;
    const dz = az - V.dot(V.subtract(position, a), forward);
    const dy = ay + a.y - position.y;
    const unload = Math.max(0, (second - touch) / (settle - touch));
    const u = share(load) - share(unload);
    const du = rate(load) / (raised - start) - rate(unload) / (settle - touch);
    // Differentiate both squared radii. Solve the resulting two
    // linear equations for the change from the midpoint velocity.
    const relative = (x: number, h: number, f: number, v: Vector) => {
      const delta = V.subtract(v, velocity);
      return x * V.dot(delta, lateral) +
        h * delta.y +
        f * V.dot(delta, forward);
    };
    const va = relative(da, ay, az, foot.velocity) + ra * change -
      (rear.reach - shortening) * rateOfShortening;
    const vb = relative(db, ay - y, az - z, support.velocity) + rb * change;
    const det = ay * z - az * y;
    const vz = (va * (ay - y) - vb * ay) / det;
    const vy = (vb * az - va * (az - z)) / det;
    position.x += forward.x * dz * u;
    position.y += dy * u;
    position.z += forward.z * dz * u;
    velocity.x += forward.x * (vz * u + dz * du);
    velocity.y += vy * u + dy * du;
    velocity.z += forward.z * (vz * u + dz * du);
  };
}

interface ILeg {
  readonly hip: Vector;
  readonly reach: number;
  readonly thigh: number;
  readonly shin: number;
  readonly frame: Frame;
}

interface ISample {
  frame: Frame;
  velocity: Vector;
}
