# Skill structure

## Rule ownership

Give each section one purpose. Give each rule one owner, the page for the work it governs. Resolve overlap and conflicts at the owner.

When an existing rule covers a failure, fix the work that broke the rule. When a rule is missing or conflicts, the correction belongs at its owner and in its inbound links.

Place a lesson from a production or campaign at the owner of the rule it adds or changes. Keep no separate list of lessons.

When shortening instructions, keep every rule. Delete a sentence only after its rule lives at its owner or in an executable check.

A repeat of a rule outside its owner is not a rule. Delete it, and content that [omission](documentation.md#omission) excludes, without moving it first. The exceptions are a restatement in an [entry file](#entry-files) and one on a [page that works alone](#shared-skills).

## Entry files

Use `AGENTS.md` as the sole entry file for agent instructions. Keep the root file under 200 lines. Include there the rules a reader needs across sessions or to start, and give each top-level skill a verb-led trigger.

Write each `AGENTS.md` as a briefing, with the most consequential points first. It may restate a consequential rule in one line with a link to its owner. A restatement matches its owner exactly, never narrower or wider. A folder's `AGENTS.md` restates only rules that are consequential in that folder.

Hold the briefing to the [writing rules](documentation.md): one point per line, a lead sentence for each group and no stale, trivial or vague line.

Open a folder's `AGENTS.md` with a brief definition of its module: what it is, what it owns and what belongs elsewhere. Follow it with the points to note when working there, the rules and pitfalls the code cannot show.

Put a rule that holds only inside one folder, such as a package, in that folder's `AGENTS.md`. When the folder's practice outgrows its `AGENTS.md`, put it in the folder's own `.agents/skills/`, routed from that `AGENTS.md`. Keep root skills for practice that holds across folders.

Keep rules for agents out of READMEs, which introduce the project to people. Cite a README only for the commands it documents.

## Skill files

Give each distinct skill a top-level `.agents/skills/<name>/SKILL.md`. Match `name` to its directory using at most 64 lowercase letters, digits and hyphens. Give the skill a short, specific third-person description.

## Headings

Use short, distinct sentence-case headings. Group related topics under an H2 and use H3s for its subsections.

Use heading slugs as link targets. Add an explicit anchor only when a link must survive a rename and the renderer supports it.

## Reading skills

Start at the root `AGENTS.md` and follow the `SKILL.md` and task links that match the task. Open only the resources the current task needs.

## Portals and resources

When a skill covers several substantial topics that can be read independently, make `SKILL.md` a portal. Keep the scope, shared rules and task-specific links there, and put each topic in its own document in the skill folder. Nest folders and portals when they help a reader reach the right topic.

Give each resource one task and a name that describes it. Name a nested portal's skill `<parent>-<folder>`.

## Link direction

Link from a portal to its children and from a consumer to the rule it uses. A child never links to an ancestor, and a rule never links to its consumers.

Keep the link graph acyclic: no page links, directly or through other pages, back to a page that leads to it. Keep every skill page reachable from its entry `AGENTS.md`.

A folder's `AGENTS.md` links to the skills it applies. A skill never links to a folder's `AGENTS.md`.

## Shared skills

Share only rules valid for every receiving project. Name tools, owners and records by role. A page whose closing note forbids editing its text keeps the tool and runtime names it uses. Leave project decisions and paths to the project's own instructions.

A page read outside its source repository works alone: a shared skill, a scaffold page, or a package's published `AGENTS.md` and `.agents/`. Keep every link on such a page inside the tree that ships with it. It may keep one brief restatement of a rule it cannot link to. Every other page except an entry file links to the rule's one owner instead of restating it.
