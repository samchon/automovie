# Skill structure

## Rule ownership

- Give each rule one owner, the page for the work it governs. Resolve overlap and conflicts there.
- Repeat a rule outside its owner only in an [entry file](#entry-files) or on a page whose readers or checks cannot open the owner.
- When an existing rule covers a failure, fix the work that broke the rule.
- When a rule is missing or conflicts, correct it at its owner and in its inbound links.
- Place each lesson from finished work at the owner of the rule it adds or changes, never in a separate list.

## Sections

Give each section one purpose and a short, distinct, sentence-case heading. Group related topics under an H2, with H3s for its subsections.

## Entry files

<!-- @reference [Claude Code memory](https://code.claude.com/docs/en/memory) advises a target under 200 lines for an instruction file, because longer files consume more context and reduce adherence. -->

- Use `AGENTS.md` as the sole entry file for agent instructions. Keep rules for agents out of READMEs, which introduce the project to people.
- Put the most consequential points first, one per line, and open each group with a lead sentence.
- Repeat a rule only if it is consequential in that folder, in one line with a link to its owner. Never make it narrower or wider.

### Root file

Keep the root `AGENTS.md` under 200 lines. Include the rules a reader needs across sessions or to start, and a verb-led trigger for each top-level skill.

### Folder files

- Open a folder's `AGENTS.md` with a brief definition of its module: what it is, what it owns and what belongs elsewhere.
- Follow the definition with the rules and pitfalls the code cannot show, and move practice that outgrows this file into the folder's `.agents/skills/` linked from here.

## Skill files

### Root and folder skills

Root skills under `.agents/skills/` state universal, cross-workspace first principles: architecture, boundaries, optimization laws, craft and verification discipline.

A folder's `AGENTS.md` and its `.agents/skills/` state that module's own coherent narrative: the boundary it guards, the laws it owns and the enduring mission it fulfills. Even when a folder skill addresses a theme a root skill covers, write it from that module's own responsibilities and contracts, never as a copy of the root rule, a temporary task list or a one-off fixture note.

### Files and portals

- Give each distinct skill a top-level `.agents/skills/<name>/SKILL.md`, with the directory's name as `name` and a short, specific third-person description.
- Make `SKILL.md` a portal when the skill covers several substantial topics that can be read independently. A portal holds only the scope and the links by task.
- Name a nested portal's skill `<parent>-<folder>`.
- Give each file in a skill one task and a name that describes it.

## Links

- Link from a portal to its children, from a consumer to the rule it uses and from a folder's `AGENTS.md` to the skills it applies.
- Never link from a child to an ancestor, from a rule to its consumers or from a skill to a folder's `AGENTS.md`.
- Never let links form a cycle between pages.
- Keep every skill page reachable from its entry `AGENTS.md`.

## Reading skills

Start at the root `AGENTS.md` and follow only the links that match the task.
