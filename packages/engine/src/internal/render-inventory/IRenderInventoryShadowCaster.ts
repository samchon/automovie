

/**
 * One light's shadow map: its depth faces and its filtering draws.
 */
export interface IRenderInventoryShadowCaster {
/**
 * The casting light's id.
 */
light: string;

/**
 * Depth faces the light's map renders, each a pass over the scene.
 */
depthFaces: number;

/**
 * Fullscreen filtering draws, each one triangle; 0 without VSM.
 */
filterDraws: number;
}
