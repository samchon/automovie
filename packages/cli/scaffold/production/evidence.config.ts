import { AutoMovieEvidenceConfig } from "@automovie/evidence";

// Each layer of the story names the layers it must cite, and each kind of
// source the layers it builds. This table is yours: add, narrow or delete
// entries as the production's folders change.
export default AutoMovieEvidenceConfig.create({
  location: import.meta.dirname,
  requireSatisfied: true,

  // Turn this on after writing checklists under docs/contracts/development.
  engineering: "disabled",

  narrative: {
    mode: "layers",
    // A layer lies in docs/body/<name>, at any depth.
    layers: [
      { name: "settings" },
      // Subject records of a production without settings.
      { name: "brief" },
      {
        name: "subjects",
        root: "docs/instructions",
        files: ["subject-*.md"],
      },
      { name: "treatments", cites: [{ layer: "settings" }] },
      { name: "scripts", cites: [{ layer: "treatments" }] },
      {
        name: "screenplay",
        cites: [{ layer: "brief" }, { layer: "subjects" }, { layer: "scripts" }],
      },
    ],
  },

  development: {
    sources: [
      {
        name: "scenes in code cite their screenplay files",
        files: [
          "src/composition/scenes/**/*.ts",
          "!src/composition/scenes/catalog/**",
        ],
        cites: [{ layer: "screenplay", units: "file" }],
      },
      {
        name: "entities in code cite their subjects",
        files: ["src/entities/**/*.ts"],
        cites: [
          // World rules and sound palettes become no entity.
          {
            layer: "settings",
            units: "file",
            except: ["**/world/**", "**/sound/**"],
          },
          {
            layer: "brief",
            units: "file",
            except: ["**/world/**", "**/sound/**"],
          },
          { layer: "subjects", units: "file" },
        ],
      },
    ],
  },
});
