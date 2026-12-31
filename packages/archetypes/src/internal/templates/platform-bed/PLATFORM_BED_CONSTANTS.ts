export const PLATFORM_BED_CONSTANTS = {
  build: {
    headboardRise: 0.4, headboardThickness: 0.04, footRadius: 0.03, footInset: 0.07,
    gripInset: 0.17, sideBoard: 0.03, sideBoardDrop: 0.04, handRoom: 0.05,
    leastBase: 0.05, baseDensity: 0.3, mattressDensity: 0.3,
  } as const,
  reference: { single: { mass: 40, thickness: 0.2 }, double: { mass: 60, thickness: 0.2 } } as const,
};
