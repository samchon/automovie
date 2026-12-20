/** Independent specimens used for the tool, table setting and workshop cases. */
export const TOOL_INPUTS = {
  hammer: { kind: "hammer", length: 0.3302, gripDiameter: 0.035, mass: 0.675, headMass: 0.448 },
  saw: { kind: "saw", length: 0.615, blade: 0.525, bladeWidth: 0.1, gripDiameter: 0.035, mass: 0.425 },
  screwdriver: { kind: "screwdriver", gripDiameter: 0.035 },
  spoon: { kind: "spoon", length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 },
  fork: { kind: "fork", blade: 0.045, bladeWidth: 0.025, gripDiameter: 0.0095 },
  ladle: { kind: "ladle", gripDiameter: 0.0095 },
  knife: { kind: "knife", gripDiameter: 0.0095 },
  primingWire: { kind: "primingWire", mass: 0.025 },
} as const;
