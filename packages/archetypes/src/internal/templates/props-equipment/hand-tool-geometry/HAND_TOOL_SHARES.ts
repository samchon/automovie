/**
 * What a lesser size of a tool is of a greater one where its author states
 * neither, as `drawHandTool` pairs them. All of them are estimates: no tool was
 * measured for them. A saw's `toothDepth` is of the pitch of its teeth, and a
 * screwdriver's `tipWidth` is that of a crossed point.
 */
export const HAND_TOOL_SHARES = {
  hammer: {
    peenLength: 0.35,
    neckDiameter: 0.7,
    clawGap: 0.44,
    clawThickness: 0.15,
    clawDrop: 0.45,
  },
  saw: { toothDepth: 0.8, cheekDiameter: 0.5, cheekSpacing: 2 / 3 },
  screwdriver: { tipLength: 1, tipThickness: 0.25, tipWidth: 0.4, tipEdge: 0.6 },
  spoon: { bowlWidth: 1, bowlDepth: 0.2 },
  fork: { tineLength: 0.75 },
  ladle: { bowlWidth: 1, bowlDepth: 0.5, hook: 1.25 },
  knife: { bladeThickness: 0.1 },
  primingWire: { pointLength: 4 },
} as const;
