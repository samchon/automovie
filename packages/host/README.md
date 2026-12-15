# @automovie/host

Install this package in the production alongside the matching AutoMovie SDK.
New productions already include it. To upgrade an existing production, run
`pnpm add -D @automovie/host` from its root with the same release as `automovie`.

The `automovie` launcher resolves `@automovie/host/command` from that root.
The host loads the selected operation and uses the production's SDK and tools.
Capture, inspection, checks, rendering, review, delivery and motion archives
run in Node. Import host APIs directly from `@automovie/host` in new Node code.
Existing imports from `automovie` remain available when the host is installed.

The launcher handles setup, help and version requests on its own.
`@automovie/template` supplies the independent production and workspace templates.
