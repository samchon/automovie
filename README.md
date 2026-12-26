# AutoMovie

AutoMovie lets you work with a coding agent to write a screenplay and stage it in 3D. The language model writes the story and TypeScript declarations. The compiler turns those declarations into deterministic motion, camera views and sound cues that you can inspect at any point in the film.

You can stop at a screenplay, export a standalone asset, render a film directly or give a video diffusion model motion hints from the same staging. The diffusion model runs separately.

## Start a production

Use Node.js 22.23.2 or later, npm and pnpm. Create a production in a new folder.

```powershell
npx automovie create my-film
Set-Location my-film
pnpm install
pnpm exec automovie doctor --subject starter
pnpm run dev
```

Open the local URL that Vite prints. The starter film is 15 seconds of black at 30 frames per second. The `doctor` command checks that the film can be prepared in Node before you open the browser.

Open the production folder in your coding agent. Record the premise and decisions in `PROJECT.md`. For a first scene, try a specific action such as “A courier sets down a mug and looks toward the door when someone knocks.”

1. Write a brief or develop settings, treatments and scripts. Write what the audience sees and hears in `docs/body/screenplay/`. Run `pnpm run evidence` to check the citations required by [the production configuration](packages/cli/scaffold/production/evidence.config.ts).
2. Declare the people, props, movement and shots in TypeScript. The [mug example](packages/cli/scaffold/production/src/examples/mugBeat.ts) relates the hand to the handle and the mouth to the rim. The [dialogue example](packages/cli/scaffold/production/src/examples/dialogueShot.ts) places the camera.
3. Register the film in [the film list](packages/cli/scaffold/production/src/composition/films/index.ts). The inspector, still capture and video renderer read the same [subjects](packages/cli/scaffold/production/src/subjects.ts). Use the inspector to choose a frame and copy its capture command.

From the production folder, run `pnpm run render --subject starter` to encode the starter film. Substitute your registered film name for `starter`. For a portable 3D asset, follow the [glTF and GLB export guide](packages/exchange/docs/export.md#run-the-production-command).

## How a scene works

A staging names bodies and describes what happens to them over time. An action can refer to a site on a body, such as the handle of a mug, and to an instant in another action, such as the first footfall of a walk.

Compose movements from motion primitives and templates. For objects and environments, start with an [archetype](packages/archetypes/README.md) or combine parts, dimensions and contact sites in your production. The compiler resolves the geometry and fits the motion to the declared rig.

Stage a model at the default `"low"` detail. Where the shot needs a smoother outline, `"high"` uses the model's drawings while keeping its joints and contact sites. A coat and a shoulder sling can follow the same wearer as [separate layers](packages/archetypes/README.md#dress-a-wearer), so the sling can come off while the coat stays on.

A compiler session tracks which inputs each calculation reads. After an edit it can reuse unaffected results. A result can include a playable motion even when a hand missed its target. Read the findings alongside the picture to distinguish a missed constraint from one the compiler could not check.

## Workspace

The [workspace](pnpm-workspace.yaml) has 16 product packages and three private members. The table lists direct workspace dependencies by folder name. It excludes development dependencies and lists optional workspace peers separately.

| Package | Responsibility | Direct dependencies |
| --- | --- | --- |
| [`@automovie/interface`](packages/interface/README.md) | Authoring types, query contracts, results and findings | None |
| [`@automovie/archetypes`](packages/archetypes/README.md) | Parametric models, garments, other coverings and environments | interface |
| [`@automovie/motions`](packages/motions/README.md) | Motion primitives and action templates | interface |
| [`@automovie/geometry`](packages/geometry/README.md) | Numerical operations, shape construction and static spatial queries | interface |
| [`@automovie/human`](packages/human/README.md) | Realistic parametric figures, skeletons, skin and hair | geometry, interface |
| [`@automovie/physics`](packages/physics/README.md) | Deterministic contact, continuous clearance, cloth and shallow water | geometry, interface |
| [`@automovie/kinematics`](packages/kinematics/README.md) | Motion compilation, pose solving and timing for any rig | geometry, interface, physics |
| [`@automovie/film`](packages/film/README.md) | Editing, cameras, lighting, sound and take admission | geometry, interface, kinematics, physics |
| [`@automovie/compiler`](packages/compiler/README.md) | Executable SDK, declaration sessions, incremental queries and stores | film, geometry, human, interface, kinematics, physics |
| [`@automovie/recovery`](packages/recovery/README.md) | Editable shapes and measurements from meshes and photos | geometry, interface |
| [`@automovie/exchange`](packages/exchange/README.md) | Media decoding, motion import, glTF, GLB and OpenTimelineIO export | compiler, geometry, interface |
| [`@automovie/render`](packages/render/README.md) | Three.js drawing, guide passes and capture requests | compiler, exchange, film, geometry, human, interface, kinematics, physics |
| [`@automovie/viewer`](packages/viewer/README.md) | Browser inspector, playback controls and Web Audio | compiler, interface, render |
| [`@automovie/evidence`](packages/evidence/README.md) | Citation checks across story documents, screenplay and code | None |
| [`@automovie/host`](packages/host/README.md) | Production commands, browser and encoder processes, file publication | compiler, film, geometry, interface. Optional peers include exchange and render |
| [`automovie`](packages/cli/README.md) | Production and workspace setup, command launcher | None |

The compiler installs the domain services. Geometry, physics, kinematics and film receive a rig as data, so they can process a person, an animal or a machine without importing the human generator. The launcher resolves the host from each production so that the production selects its SDK version.

The private members are [`@automovie/config`](config/package.json) for shared tooling, [`@automovie/test`](test/package.json) for benchmarks and the test type program, and [`@automovie/website`](website/package.json) for the site. The [repository root](package.json) is the private package `@automovie/station`.

## License

AutoMovie uses the [MIT license](LICENSE).
