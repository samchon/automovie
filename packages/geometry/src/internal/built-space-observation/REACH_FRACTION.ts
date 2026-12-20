/**
 * The greatest fraction of the way from a corner or threshold toward the
 * anchor a station eye may stand, so the eye still reads from its corner or
 * its opening rather than from the middle: Pascal Editor keeps its corner
 * steps within `step <= toMiddle * 0.8` (`pascalorg/editor` at `d1a23f1`, MIT
 * License, Copyright (c) 2026 Pascal Group Inc.,
 * `packages/core/src/agent-operations/scene-view.ts#L1130`).
 */
export const REACH_FRACTION: number = 0.8;
