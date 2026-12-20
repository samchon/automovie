import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightBounce as Bounce,
  IAutoMovieMotionFlightContinuation as Continuation,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// pooltool b0d23067, pooltool/physics/resolve/sphere_half_space_collision.py:9-61,
// tests/physics/resolve/ball_table/test_frictional_inelastic.py:29-61.
// Divide the tangential impulse by mass. With I = k m R² the contact speed
// changes by (1 + 1/k) times that increment, giving 2/7 for a solid sphere.
// Drake a09e1934 examples/bouncing_ball/bouncing_ball.h:106-130 and
// test/bouncing_ball_test.cc:17-73 describe the opposite normal velocities.
export function sphereResponse(
  { normal, before }: Impact,
  surface: Vector,
  radius: number,
  { restitution, friction, gyration }: Bounce,
  spin: Vector,
): Pick<Continuation, "after" | "spin"> | null {
  if (!(restitution >= 0 && restitution <= 1 && friction >= 0 && friction <= Number.MAX_VALUE &&
      gyration > 0 && gyration <= 2 / 3)) return null;
  const relative: Vector = V.subtract(before.velocity, surface);
  const approach: number = -V.dot(relative, normal);
  if (!(approach > 0)) return null;
  const tangent: Vector = V.addScaled(V.addScaled(relative, normal, approach), V.cross(spin, normal), -radius);
  const slip: number = Math.hypot(tangent.x, tangent.y, tangent.z);
  const normalChange: number = (1 + restitution) * approach;
  const share: number = slip === 0 ? 0 : Math.min(gyration / (1 + gyration), friction * normalChange / slip);
  const change: Vector = V.scale(tangent, -share);
  const velocity: Vector = V.add(V.addScaled(before.velocity, normal, normalChange), change);
  const angular: Vector = share === 0 ? { ...spin }
    : V.addScaled(spin, V.cross(change, normal), 1 / (gyration * radius));
  if (!(Math.max(slip, Math.abs(velocity.x), Math.abs(velocity.y), Math.abs(velocity.z),
      Math.abs(angular.x), Math.abs(angular.y), Math.abs(angular.z)) <= Number.MAX_VALUE)) return null;
  return { after: { position: { ...before.position }, velocity }, spin: angular };
}
