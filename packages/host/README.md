# @automovie/host

New productions install `@automovie/host` with the SDK. To upgrade an older production, run `pnpm add -D @automovie/host@<version>` in its root. Replace `<version>` with the release printed by `pnpm exec automovie --version`.

The `automovie` launcher resolves `@automovie/host/executable` from that root. The host loads the selected operation and uses the production's SDK and tools. Capture, inspection, checks, rendering, review, delivery and motion archives run in Node. Import host APIs directly from `@automovie/host` in new Node code. Move production API imports from `automovie` to `@automovie/host` and replace the `AutoMovieCli` prefix with `AutoMovieHost`. For capture sessions use `AutoMovieHostCaptureSession.open`. The root exposes typed operations. The executable accepts the original argument vector.

The launcher handles setup, help and version requests on its own. `@automovie/template` supplies the independent production and workspace templates.
