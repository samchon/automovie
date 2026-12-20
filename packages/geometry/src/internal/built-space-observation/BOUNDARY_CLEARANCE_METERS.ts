/**
 * Least plan distance, in metres, between a station eye and its space's
 * section boundary, so no eye stands in a wall: Pascal Editor's
 * `clearanceOf(outline, point) >= 0.25` (`pascalorg/editor` at `d1a23f1`, MIT
 * License, Copyright (c) 2026 Pascal Group Inc.,
 * `packages/core/src/agent-operations/scene-view.ts#L1133`).
 */
export const BOUNDARY_CLEARANCE_METERS: number = 0.25;
