/**
 * Gallery take computation, motion inventory, scene status, and playground
 * performance runtime for the take worker, server-side build pages, and
 * benchmarks. Imports `@automovie/motions` and `@automovie/human`, and uses
 * no `node:*` built-ins so it bundles cleanly into Web Workers.
 */
export * from "./motions/package/MotionInventory";
export * from "./playground/data/PLAYGROUND_BODIES";
export * from "./playground/package/PlaygroundBodies";
export * from "./playground/package/PlaygroundChain";
export * from "./playground/package/PlaygroundObjects";
export * from "./playground/package/PlaygroundPerformance";
export * from "./playground/package/playgroundVehicleTrajectory";
export * from "./scenes/package/SceneStatus";
export * from "./takes/package/TakeCompute";
