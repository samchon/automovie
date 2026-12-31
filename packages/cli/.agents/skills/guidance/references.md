# Write installed references

Keep each shipped instruction tree navigable on its own. Route each shipped skill by task from its `AGENTS.md`. Check reachability, anchors and cycles after placeholder expansion. Resolve shared links in the repository too.

Keep relative links inside the installed instruction tree or the package that ships the page. To reach a declaration package from a production, name its installed guide in inline code as `node_modules/@automovie/<package>/AGENTS.md`. Resolve that path from the production even when the workspace root holds the instructions.

Name SDK operations by public `Owner.member` paths. Update all uses when renaming an operation.

In shipped samples, import only package roots or subpaths listed in the published `exports`.

[Verify installed links and names](../scaffold/verification.md).
