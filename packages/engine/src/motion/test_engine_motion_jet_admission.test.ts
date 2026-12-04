import { AutoMovieEngineMotionJet } from "@automovie/engine";

/**
 * Invalid bell geometry and overlapping pulse phases identify the input to change.
 *
 * Scenarios:
 *
 * 1. A zero-radius bell refuses its radius.
 * 2. A positive refill extending past the next contraction refuses its share.
 */
export function test_engine_motion_jet_admission(): void {
  const props: AutoMovieEngineMotionJet.IProps = {
    radius: 0.1,
    depth: 0.08,
    opening: 0.03,
    mass: 1,
    period: 2,
    contraction: 0.4,
    refill: 0.5,
    closing: 0.3,
    drag: 1,
    origin: { x: 0, y: 0, z: 0 },
    direction: { x: 0, y: 0, z: 1 },
    start: 0,
    count: 2,
  };
  const size = AutoMovieEngineMotionJet.prepare({ ...props, radius: 0 });
  if (size.success || size.type !== "size" || size.axis !== "radius")
    throw new Error("A zero-radius bell must identify its radius.");
  const shares = AutoMovieEngineMotionJet.prepare({ ...props, refill: 0.61 });
  if (shares.success || shares.type !== "shares" || shares.axis !== "refill")
    throw new Error("Refilling past the period must identify the refill share.");
}
