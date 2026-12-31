# AutoMovie

AutoMovie lets you work with a coding agent to write a screenplay and stage it in 3D. The language model writes the story and TypeScript declarations. The compiler turns those declarations into deterministic motion, camera views and sound cues that you can inspect at any point in the film.

You can stop at a screenplay, export a standalone asset, render a film directly or give a video diffusion model motion hints from the same staging. The diffusion model runs separately.

For AutoMovie to succeed, its realistic human figures must look convincing at first sight. Viewers can read a character's expression and posture in a single frame. A distorted eyelid can change where the character seems to look. A sharp crease where the arm meets the chest can make a relaxed pose look strained. Even when the compiler reproduces the action exactly, those defects can contradict what the screenplay asks the audience to see.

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

1. Write a brief or develop settings, treatments and scripts. Write what the audience sees and hears in `docs/body/screenplay/`. Run `pnpm run evidence` to check the citations required by [the production configuration](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/evidence.config.ts).
2. Declare the people, props, movement and shots in TypeScript. The [mug example](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/mugBeat.ts) relates the hand to the handle and the mouth to the rim. The [dialogue example](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/dialogueShot.ts) places the camera.
3. Register the film in [the film list](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/composition/films/index.ts). The inspector, still capture and video renderer read the same [subjects](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/subjects.ts). Use the inspector to choose a frame and copy its capture command.

From the production folder, run `pnpm run render --subject starter` to encode the starter film. Substitute your registered film name for `starter`. For a portable 3D asset, follow the [glTF and GLB export guide](https://github.com/samchon/automovie/blob/master/packages/exchange/docs/export.md#run-the-production-command).

## How a scene works

A staging names bodies and describes what happens to them over time. An action can refer to a site on a body, such as the handle of a mug, and to an instant in another action, such as the first footfall of a walk.

Build a motion template from primitives and other templates by naming their goals, contacts and timing dependencies. For objects and environments, start with an [archetype](https://github.com/samchon/automovie/blob/master/packages/archetypes/README.md) or combine parts, dimensions and contact sites in your production. The compiler combines the declarations. The engines resolve the geometry and fit the motion to the declared rig.

Stage a model at the default `"low"` detail. Where the shot needs a smoother outline, `"high"` uses the model's drawings while keeping its joints and contact sites. A coat and a shoulder sling can follow the same wearer as [separate layers](https://github.com/samchon/automovie/blob/master/packages/archetypes/README.md), so the sling can come off while the coat stays on.

A compiler session tracks which inputs each calculation reads. After an edit it can reuse unaffected results. A result can include a playable motion even when a hand missed its target. Read the findings alongside the picture to distinguish a missed constraint from one the compiler could not check.

## Workspace

The [workspace](https://github.com/samchon/automovie/blob/master/pnpm-workspace.yaml) has 17 product packages and three private members. The table lists direct workspace dependencies by folder name. It excludes development dependencies and lists optional workspace peers separately.

| Package | Responsibility | Direct dependencies |
| --- | --- | --- |
| [`@automovie/interface`](https://github.com/samchon/automovie/blob/master/packages/interface/README.md) | Authoring types, query contracts, results and findings | None |
| [`@automovie/archetypes`](https://github.com/samchon/automovie/blob/master/packages/archetypes/README.md) | Parametric primitives, templates, models, garments and other coverings | interface |
| [`@automovie/environments`](https://github.com/samchon/automovie/blob/master/packages/environments/README.md) | Buildings, rooms, openings, ground and routes | interface |
| [`@automovie/motions`](https://github.com/samchon/automovie/blob/master/packages/motions/README.md) | Motion primitives and action templates | interface |
| [`@automovie/geometry`](https://github.com/samchon/automovie/blob/master/packages/geometry/README.md) | Numerical operations, shape construction and static spatial queries | interface |
| [`@automovie/human`](https://github.com/samchon/automovie/blob/master/packages/human/README.md) | Realistic parametric figures, skeletons, skin and hair | geometry, interface |
| [`@automovie/physics`](https://github.com/samchon/automovie/blob/master/packages/physics/README.md) | Deterministic contact, continuous clearance, cloth and shallow water | geometry, interface |
| [`@automovie/kinematics`](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) | Motion compilation, pose solving and timing for any rig | geometry, interface, physics |
| [`@automovie/film`](https://github.com/samchon/automovie/blob/master/packages/film/README.md) | Editing, cameras, lighting, sound and take admission | geometry, interface, kinematics, physics |
| [`@automovie/compiler`](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) | Executable SDK, declaration sessions, incremental queries and stores | film, geometry, human, interface, kinematics, physics |
| [`@automovie/recovery`](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md) | Editable shapes and measurements from meshes and photos | geometry, interface |
| [`@automovie/exchange`](https://github.com/samchon/automovie/blob/master/packages/exchange/README.md) | Media decoding, motion import, glTF, GLB and OpenTimelineIO export | compiler, geometry, interface |
| [`@automovie/render`](https://github.com/samchon/automovie/blob/master/packages/render/README.md) | Three.js drawing, guide passes and capture requests | compiler, exchange, film, geometry, human, interface, kinematics, physics |
| [`@automovie/viewer`](https://github.com/samchon/automovie/blob/master/packages/viewer/README.md) | Browser inspector, playback controls and Web Audio | compiler, interface, render |
| [`@automovie/evidence`](https://github.com/samchon/automovie/blob/master/packages/evidence/README.md) | Citation checks across story documents, screenplay and code | None |
| [`@automovie/host`](https://github.com/samchon/automovie/blob/master/packages/host/README.md) | Production commands, browser and encoder processes, file publication | compiler, film, geometry, interface. Optional peers include exchange and render |
| [`automovie`](https://github.com/samchon/automovie/blob/master/packages/cli/README.md) | Production and workspace setup, command launcher | None |

The compiler installs the domain services. Geometry, physics, kinematics and film receive a rig as data, so they can process a person, an animal or a machine without importing the human generator. The launcher resolves the host from each production so that the production selects its SDK version.

The private members are [`@automovie/config`](https://github.com/samchon/automovie/blob/master/config/package.json) for shared tooling, [`@automovie/test`](https://github.com/samchon/automovie/blob/master/test/package.json) for benchmarks and the test type program, and [`@automovie/website`](https://github.com/samchon/automovie/blob/master/website/package.json) for the site. The [repository root](https://github.com/samchon/automovie/blob/master/package.json) is the private package `@automovie/station`.

## License

AutoMovie uses the [MIT license](https://github.com/samchon/automovie/blob/master/LICENSE).
