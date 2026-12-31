export namespace AutoMovieArchetypeChariot {
  /** Reference draught animal measurements in metres. */
  export const REFERENCE = {
    animal: {
      affordances: [
        { id: "withers", frame: { translation: { x: 0, y: 1.6, z: 0 } } },
        { id: "buttock", frame: { translation: { x: 0, y: 1.05, z: -1.72 } } },
        {
          id: "leftTug",
          frame: { translation: { x: 0.24, y: 1.12, z: -0.45 } },
        },
        {
          id: "leftTerret",
          frame: { translation: { x: 0.08, y: 1.54, z: -0.45 } },
        },
        {
          id: "leftDraft",
          frame: { translation: { x: 0.2, y: 1.016, z: 0.05 } },
        },
      ],
      dimensions: { withersHeight: 1.6 },
    },
  } as const;
}
